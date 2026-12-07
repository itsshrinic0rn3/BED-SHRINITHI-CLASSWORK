const express = require('express');
const Joi = require('joi');
const bookCopyController = require('./controllers/bookCopyController');
const bookController = require('./controllers/bookController');
const authorController = require('./controllers/authorController');

const copySchema = Joi.object({
    isbn: Joi.string().length(10).required(),
    copyNo: Joi.number().integer().min(1).required()
});


const app = express();
app.use(express.json());
app.get('/authors', authorController.getAllAuthors);
app.get('/authors/:id', authorController.getAuthorById);
app.post('/authors', authorController.createAuthor);
app.put('/authors/:id', authorController.updateAuthor);
// DELETE one copy of a book
app.delete('/books/:isbn/copies/:copyNo', bookCopyController.deleteCopy);

app.delete('/authors/:id', authorController.deleteAuthor);

// GET one book by ISBN
app.get('/books/:isbn', bookController.getBookByIsbn);

// GET one copy of a book
app.get('/books/:isbn/copies/:copyNo', bookCopyController.getCopy);
app.post('/books/:isbn/copies', bookCopyController.createCopy);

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