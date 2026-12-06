const express = require('express');
const sql = require('mssql');
const dbConfig = require('./dbConfig');
const Joi = require('joi');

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
app.delete('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();

        request.input('isbn', sql.Char(10), req.params.isbn);
        request.input('copyNo', sql.TinyInt, req.params.copyNo);

        const result = await request.query(
            'DELETE FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.status(204).send();

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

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
app.get('/books/:isbn', async (req, res) => {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();

        request.input('isbn', sql.Char(10), req.params.isbn);

        const result = await request.query(
            'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book WHERE ISBN = @isbn'
        );

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.status(200).json(result.recordset[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

// GET one copy of a book
app.get('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();

        request.input('isbn', sql.Char(10), req.params.isbn);
        request.input('copyNo', sql.Int, req.params.copyNo);

        const result = await request.query(
            'SELECT ISBN, CopyNo, DateIn, RentalRate, Status FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.status(200).json(result.recordset[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

// POST a new book and its author
app.post('/books', async (req, res) => {
    const { isbn, title, yearPublish, publisherId, bookCat, authorId } = req.body;

    let connection;
    let transaction;

    try {
        connection = await sql.connect(dbConfig);

        transaction = new sql.Transaction(connection);
        await transaction.begin();

        const bookRequest = transaction.request();

        bookRequest.input('isbn', sql.Char(10), isbn);
        bookRequest.input('title', sql.VarChar(200), title);
        bookRequest.input('yearPublish', sql.Char(4), yearPublish);
        bookRequest.input('publisherId', sql.SmallInt, publisherId);
        bookRequest.input('bookCat', sql.Char(2), bookCat);

        const bookResult = await bookRequest.query(
            'INSERT INTO Book (ISBN, Title, YearPublish, PublisherID, BookCat) ' +
            'OUTPUT INSERTED.* VALUES (@isbn, @title, @yearPublish, @publisherId, @bookCat)'
        );

        const authorRequest = transaction.request();

        authorRequest.input('isbn', sql.Char(10), isbn);
        authorRequest.input('authorId', sql.SmallInt, authorId);

        await authorRequest.query(
            'INSERT INTO BookAuthor (ISBN, AuthorID) VALUES (@isbn, @authorId)'
        );

        await transaction.commit();

        res.status(201).json(bookResult.recordset[0]);

    } catch (err) {
        console.error(err);

        if (transaction) {
            try {
                await transaction.rollback();
            } catch (rollbackErr) {
                console.error(rollbackErr);
            }
        }

        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

app.get('/books', async (req, res) => {
    const title = req.query.title;
    console.log('Search title:', title);
    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();

        let query = 'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book';

        if (title) {
    query += " WHERE Title LIKE '%' + @title + '%'";
    request.input('title', sql.VarChar(200), title);
}

        const result = await request.query(query);
        res.status(200).json(result.recordset);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });

    } finally {
        if (connection) await connection.close();
    }
});

// PUT: change one copy's rental rate
app.put('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();

        request.input('isbn', sql.Char(10), req.params.isbn);
        request.input('copyNo', sql.TinyInt, req.params.copyNo);
        request.input('rentalRate', sql.SmallMoney, req.body.rentalRate);

        const result = await request.query(
            'UPDATE BookCopy SET RentalRate = @rentalRate OUTPUT INSERTED.* ' +
            'WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.status(200).json(result.recordset[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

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

app.put('/books/:isbn/copies/:copyNo/return', async (req, res) => {
    const { error, value } = copySchema.validate(req.params);

    if (error)
        return res.status(400).json({ error: error.details[0].message });

    try {
        const available = await checkAvailable(value.isbn, value.copyNo);

        if (available === null)
            return res.status(404).json({ error: 'Not found' });

        if (available === true)
            return res.status(409).json({ error: 'Copy is not rented' });

        await markReturned(value.isbn, value.copyNo);

        res.status(200).json({
            ISBN: value.isbn,
            copyNo: value.copyNo,
            Status: 'D'
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.put('/books/:isbn/copies/:copyNo/rent', async (req, res) => {
    const { error, value } = copySchema.validate(req.params);

if (error)
    return res.status(400).json({ error: error.details[0].message });

const isbn = value.isbn;
const copyNo = value.copyNo;

    try {
        const available = await checkAvailable(isbn, copyNo);

        if (available === null)
            return res.status(404).json({ error: 'Not found' });

        if (available === false)
            return res.status(409).json({ error: 'Copy is already rented' });

        await markRented(isbn, copyNo);

        res.status(200).json({
            ISBN: isbn,
            copyNo: copyNo,
            Status: 'M'
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

const server = app.listen(3001, () => {
    console.log('Listening on port 3001');
});

server.ref();
setInterval(() => {}, 1000);