const sql = require('mssql');
const dbConfig = require('../dbConfig');

async function getCopy(isbn, copyNo) {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();
        request.input('isbn', sql.Char(10), isbn);
        request.input('copyNo', sql.Int, copyNo);

        const result = await request.query(
            'SELECT ISBN, CopyNo, DateIn, RentalRate, Status FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );

        if (result.recordset.length === 0) {
            return null;
        }

        return result.recordset[0];
    } finally {
        if (connection) await connection.close();
    }
}

async function deleteCopy(isbn, copyNo) {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();
        request.input('isbn', sql.Char(10), isbn);
        request.input('copyNo', sql.TinyInt, copyNo);

        const result = await request.query(
            'DELETE FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );

        return result.rowsAffected[0];
    } finally {
        if (connection) await connection.close();
    }
}

module.exports = {
    getCopy,
    deleteCopy
};