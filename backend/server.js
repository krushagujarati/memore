// backend/server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const memoryRoutes = require('./routes/memoryRoutes');
const connectGridFS = require('./config/gridfs');

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/memories', memoryRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server running successfully!' });
});

// Validate environment variable
if (!process.env.MONGO_URI) {
  console.error('❌ MONGO_URI is missing in .env file');
  process.exit(1);
}

// Connect MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then((conn) => {
    console.log('✅ MongoDB connected successfully');

    // Initialize GridFS only after DB connection
    connectGridFS(conn.connection);

    // Start server
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  })
  .catch((err) => console.error('❌ MongoDB connection error:', err.message));
  
const fileRoutes = require('./routes/fileRoutes');
app.use('/api/files', fileRoutes);
