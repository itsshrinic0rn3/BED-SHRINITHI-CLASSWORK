const authorModel = require('../models/authorModel');

async function getAllAuthors(req, res) {
    try {
        const authors = await authorModel.getAllAuthors();
        res.status(200).json(authors);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error retrieving authors');
    }
}

async function getAuthorById(req, res) {
    try {
        const author = await authorModel.getAuthorById(req.params.id);

        if (author === null) {
            return res.status(404).send('Author not found');
        }

        res.status(200).json(author);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error retrieving author');
    }
}

async function createAuthor(req, res) {
    try {
        const { id, name } = req.body;

        await authorModel.createAuthor(id, name);

        res.status(201).send('Author created successfully');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error creating author');
    }
}

async function updateAuthor(req, res) {
    try {
        const rowsUpdated = await authorModel.updateAuthor(req.params.id, req.body.name);

        if (rowsUpdated === 0) {
            return res.status(404).send('Author not found');
        }

        res.status(200).send('Author updated successfully');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating author');
    }
}

async function deleteAuthor(req, res) {
    try {
        const rowsDeleted = await authorModel.deleteAuthor(req.params.id);

        if (rowsDeleted === 0) {
            return res.status(404).send('Author not found');
        }

        res.status(204).send();
    } catch (err) {
        console.error(err);
        res.status(500).send('Error deleting author');
    }
}

module.exports = {
    getAllAuthors,
    getAuthorById,
    createAuthor,
    updateAuthor,
    deleteAuthor
};