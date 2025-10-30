// backend/routes/fileRoutes.js
const express = require('express');
const mongoose = require('mongoose');
const { GridFSBucket, ObjectId } = require('mongodb');

const router = express.Router();

let gfs;
mongoose.connection.once('open', () => {
  gfs = new GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' });
});

// 📥 GET file by ID
router.get('/:id', async (req, res) => {
  try {
    const fileId = new ObjectId(req.params.id);
    const downloadStream = gfs.openDownloadStream(fileId);

    res.set('Content-Type', 'image/jpeg'); // or generic: application/octet-stream

    downloadStream.on('data', (chunk) => {
      res.write(chunk);
    });

    downloadStream.on('error', (err) => {
      console.error('Stream error:', err);
      res.status(404).json({ error: 'File not found' });
    });

    downloadStream.on('end', () => {
      res.end();
    });
  } catch (err) {
    console.error('Error retrieving file:', err);
    res.status(500).json({ error: 'Invalid file ID' });
  }
});

module.exports = router;
