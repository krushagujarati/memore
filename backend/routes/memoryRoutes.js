// backend/routes/memoryRoutes.js
const express = require('express');
const multer = require('multer');
const { GridFsStorage } = require('multer-gridfs-storage');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { protect } = require('../middleware/authMiddleware');
const Memory = require('../models/Memory');

dotenv.config();
const router = express.Router();

// ------------------------------
// ⚙️ GridFS Storage Setup (Stable)
// ------------------------------
const storage = new GridFsStorage({
  url: process.env.MONGO_URI,
  options: { useNewUrlParser: true, useUnifiedTopology: true },

  file: (req, file) => {
    if (!file || !file.originalname) {
      console.error('❌ Invalid file: Missing originalname');
      return null;
    }

    const allowedTypes = [
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/gif',
      'video/mp4',
      'video/quicktime',
      'audio/mpeg',
      'audio/wav',
      'application/pdf',
      'application/msword',
      'text/plain',
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      console.warn(`⚠️ Unsupported file type: ${file.mimetype}`);
      return null;
    }

    return {
      bucketName: 'memories',
      filename: `${Date.now()}-${file.originalname}`,
      metadata: { uploadedBy: req.user?._id || 'anonymous' },
    };
  },
});

const upload = multer({ storage });

// ------------------------------
// 📤 Upload a Memory
// ------------------------------
router.post('/upload', protect, upload.single('file'), async (req, res) => {
  try {
    console.log('📂 Uploaded file info:', req.file);

    const { title, description, unlockDate } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'No valid file uploaded.' });
    }

    const fileId = req.file.id || req.file._id || null;
    if (!fileId) {
      console.error('❌ File ID missing after upload:', req.file);
      return res.status(500).json({ message: 'File upload failed internally.' });
    }

    const newMemory = new Memory({
      title,
      description,
      fileId,
      unlockDate,
      userId: req.user._id,
    });

    await newMemory.save();

    res.status(201).json({
      message: '✅ Memory uploaded successfully',
      memory: newMemory,
    });
  } catch (error) {
    console.error('❌ Upload error:', error);
    res.status(500).json({ message: 'Server error during upload', error });
  }
});

// ------------------------------
// 📁 Get All Memories
// ------------------------------
router.get('/', protect, async (req, res) => {
  try {
    const memories = await Memory.find({ userId: req.user._id }).sort({
      uploadDate: -1,
    });
    res.json(memories);
  } catch (error) {
    console.error('❌ Fetch memories error:', error);
    res.status(500).json({ message: 'Error fetching memories' });
  }
});

// ------------------------------
// 🔓 Get a Single Memory (If Unlocked)
// ------------------------------
router.get('/:id', protect, async (req, res) => {
  try {
    const memory = await Memory.findById(req.params.id);
    if (!memory) return res.status(404).json({ message: 'Memory not found' });

    // Ownership check
    if (memory.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const now = new Date();
    if (now < memory.unlockDate) {
      const timeDiff = memory.unlockDate - now;
      const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

      let timeMessage = '';
      if (daysLeft > 1) timeMessage = `${daysLeft} days`;
      else if (daysLeft === 1) timeMessage = '1 day';
      else {
        const hoursLeft = Math.ceil(timeDiff / (1000 * 60 * 60));
        timeMessage = `${hoursLeft} hours`;
      }

      return res.status(403).json({
        message: `📅 Memory will unlock in ${timeMessage}`,
        unlocksOn: memory.unlockDate,
      });
    }

    // ✅ Stream file from GridFS
    const gfsBucket = req.app.locals.gfsBucket;
    if (!gfsBucket) {
      console.error('❌ GridFS bucket missing in app.locals');
      return res.status(500).json({ message: 'File storage not initialized' });
    }

    const fileId = new mongoose.Types.ObjectId(memory.fileId);
    const downloadStream = gfsBucket.openDownloadStream(fileId);

    res.set('Content-Type', 'application/octet-stream');
    downloadStream.on('error', (err) => {
      console.error('❌ File stream error:', err);
      res.status(500).json({ message: 'Error streaming memory file' });
    });

    downloadStream.pipe(res);
  } catch (error) {
    console.error('❌ Get memory error:', error);
    res.status(500).json({ message: 'Error retrieving memory' });
  }
});

module.exports = router;
