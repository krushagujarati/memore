// backend/config/db.js
const mongoose = require('mongoose');
const { GridFSBucket } = require('mongodb');

let gfsBucket; // To export GridFSBucket globally

const connectDB = async (app) => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    const db = mongoose.connection.db;

    // Setup GridFS bucket for storing uploaded files
    gfsBucket = new GridFSBucket(db, { bucketName: 'memories' });

    // Attach to app locals for easy access in routes
    app.locals.gfsBucket = gfsBucket;
    app.locals.db = db;

    console.log('✅ GridFS Bucket initialized');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  }
};

// Export both the function and the bucket
module.exports = { connectDB, getGridFSBucket: () => gfsBucket };
