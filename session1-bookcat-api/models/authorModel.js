const sql = require('mssql');
const dbConfig = require('../dbConfig');

async function getAllAuthors() {
    try {
        const pool = await sql.connect(dbConfig);

        const result = await pool.request().query(
            'SELECT AuthorID, Name FROM Author'
        );

        return result.recordset;
    } finally {
        await sql.close();
    }
}

async function getAuthorById(id) {
    try {
        const pool = await sql.connect(dbConfig);

        const result = await pool.request()
            .input('id', sql.Int, id)
            .query('SELECT AuthorID, Name FROM Author WHERE AuthorID = @id');

        if (result.recordset.length === 0) {
            return null;
        }

        return result.recordset[0];
    } finally {
        await sql.close();
    }
}

async function createAuthor(id, name) {
    try {
        const pool = await sql.connect(dbConfig);

        await pool.request()
            .input('id', sql.Int, id)
            .input('name', sql.NVarChar, name)
            .query('INSERT INTO Author (AuthorID, Name) VALUES (@id, @name)');
    } finally {
        await sql.close();
    }
}

async function updateAuthor(id, name) {
    try {
        const pool = await sql.connect(dbConfig);

        const result = await pool.request()
            .input('id', sql.Int, id)
            .input('name', sql.NVarChar, name)
            .query('UPDATE Author SET Name = @name WHERE AuthorID = @id');

        return result.rowsAffected[0];
    } finally {
        await sql.close();
    }
}

async function deleteAuthor(id) {
    try {
        const pool = await sql.connect(dbConfig);

        const result = await pool.request()
            .input('id', sql.Int, id)
            .query('DELETE FROM Author WHERE AuthorID = @id');

        return result.rowsAffected[0];
    } finally {
        await sql.close();
    }
}

module.exports = {
    getAllAuthors,
    getAuthorById,
    createAuthor,
    updateAuthor,
    deleteAuthor
};