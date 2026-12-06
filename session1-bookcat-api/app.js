const express = require('express');
const sql = require('mssql');
const dbConfig = require('./dbConfig');
const Joi = require('joi');
const bookCopyController = require('./controllers/bookCopyController');
const bookController = require('./controllers/bookController');

const copySchema = Joi.object({
    isbn: Joi.string().length(10).required(),
    copyNo: Joi.number().integer().min(1).required()
});


const app = express();
app.use(express.json());
app.get('/authors', async (req, res) => {
    try {
        const pool = await sql.connect(dbConfig);

        const result = await pool.request().query(
            'SELECT AuthorID, Name FROM Author'
        );

        res.status(200).json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error retrieving authors');
    } finally {
        await sql.close();
    }
});
app.get('/authors/:id', async (req, res) => {
    try {
        const pool = await sql.connect(dbConfig);

        const result = await pool.request()
            .input('id', sql.Int, req.params.id)
            .query('SELECT AuthorID, Name FROM Author WHERE AuthorID = @id');

        if (result.recordset.length === 0) {
            return res.status(404).send('Author not found');
        }

        res.status(200).json(result.recordset[0]);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error retrieving author');
    } finally {
        await sql.close();
    }
});
app.post('/authors', async (req, res) => {
    try {
        const { id, name } = req.body;

        const pool = await sql.connect(dbConfig);

        await pool.request()
            .input('id', sql.Int, id)
            .input('name', sql.NVarChar, name)
            .query(
                'INSERT INTO Author (AuthorID, Name) VALUES (@id, @name)'
            );

        res.status(201).send('Author created successfully');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error creating author');
    } finally {
        await sql.close();
    }
});

app.put('/authors/:id', async (req, res) => {
    try {
        const { name } = req.body;
        const id = req.params.id;

        const pool = await sql.connect(dbConfig);

        const result = await pool.request()
            .input('id', sql.Int, id)
            .input('name', sql.NVarChar, name)
            .query(
                'UPDATE Author SET Name = @name WHERE AuthorID = @id'
            );

        if (result.rowsAffected[0] === 0) {
            return res.status(404).send('Author not found');
        }

        res.status(200).send('Author updated successfully');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating author');
    } finally {
        await sql.close();
    }
});

// DELETE one copy of a book
app.delete('/books/:isbn/copies/:copyNo', bookCopyController.deleteCopy);

app.delete('/authors/:id', async (req, res) => {
    try {
        const id = req.params.id;

        const pool = await sql.connect(dbConfig);

        const result = await pool.request()
            .input('id', sql.Int, id)
            .query('DELETE FROM Author WHERE AuthorID = @id');

        if (result.rowsAffected[0] === 0) {
            return res.status(404).send('Author not found');
        }

        res.status(204).send();
    } catch (err) {
        console.error(err);
        res.status(500).send('Error deleting author');
    } finally {
        await sql.close();
    }
});

// GET one book by ISBN
app.get('/books/:isbn', bookController.getBookByIsbn);

// GET one copy of a book
app.get('/books/:isbn/copies/:copyNo', bookCopyController.getCopy);

app.get('/books', bookController.getAllBooks);
app.post('/books', bookController.createBook);

// PUT: change one copy's rental rate
app.put('/books/:isbn/copies/:copyNo', bookCopyController.updateRate);

async function checkAvailable(isbn, copyNo) {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query(
                'SELECT Status FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo'
            );

        if (result.recordset.length === 0) return null;

        return result.recordset[0].Status === 'D';

    } finally {
        if (connection) await connection.close();
    }
}

async function markRented(isbn, copyNo) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query("UPDATE BookCopy SET Status = 'M' WHERE ISBN = @isbn AND CopyNo = @copyNo");
    } finally {
        if (connection) await connection.close();
    }
}
async function markReturned(isbn, copyNo) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query("UPDATE BookCopy SET Status = 'D' WHERE ISBN = @isbn AND CopyNo = @copyNo");
    } finally {
        if (connection) await connection.close();
    }
}

app.put('/books/:isbn/copies/:copyNo/return', bookCopyController.returnCopy);

app.put('/books/:isbn/copies/:copyNo/rent', bookCopyController.rentCopy);

const server = app.listen(3001, () => {
    console.log('Listening on port 3001');
});

server.ref();
setInterval(() => {}, 1000);