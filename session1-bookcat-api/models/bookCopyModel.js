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

async function updateRate(isbn, copyNo, rentalRate) {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();
        request.input('isbn', sql.Char(10), isbn);
        request.input('copyNo', sql.TinyInt, copyNo);
        request.input('rentalRate', sql.SmallMoney, rentalRate);

        const result = await request.query(
            'UPDATE BookCopy SET RentalRate = @rentalRate OUTPUT INSERTED.* ' +
            'WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );

        if (result.rowsAffected[0] === 0) {
            return null;
        }

        return result.recordset[0];
    } finally {
        if (connection) await connection.close();
    }
}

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

async function addCopy(isbn, copyNo, rentalRate) {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .input('rentalRate', sql.SmallMoney, rentalRate)
            .query(`INSERT INTO BookCopy
                        (ISBN, CopyNo, RentalRate, Status, DateIn)
                    OUTPUT INSERTED.*
                    VALUES (@isbn, @copyNo, @rentalRate, 'D',
                            CAST(GETDATE() AS date))`);

        return result.recordset[0];
    } finally {
        if (connection) await connection.close();
    }
}

module.exports = {
    getCopy,
    updateRate,
    deleteCopy,
    checkAvailable,
    markRented,
    markReturned,
    addCopy
};