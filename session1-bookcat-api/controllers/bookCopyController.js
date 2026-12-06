const bookCopyModel = require('../models/bookCopyModel');

async function getCopy(req, res) {
    try {
        const copy = await bookCopyModel.getCopy(req.params.isbn, req.params.copyNo);

        if (copy === null) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.status(200).json(copy);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

async function deleteCopy(req, res) {
    try {
        const rowsDeleted = await bookCopyModel.deleteCopy(req.params.isbn, req.params.copyNo);

        if (rowsDeleted === 0) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.status(204).send();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

async function updateRate(req, res) {
    try {
        const copy = await bookCopyModel.updateRate(
            req.params.isbn,
            req.params.copyNo,
            req.body.rentalRate
        );

        if (copy === null) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.status(200).json(copy);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

module.exports = {
    getCopy,
    deleteCopy,
    updateRate
};