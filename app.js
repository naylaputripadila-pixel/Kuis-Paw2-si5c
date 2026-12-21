require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const logger = require('./middlewares/logger');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const rentalmobilRoutes = require('./routes/rentalmobilRoutes');
const rentalBookingRoutes = require('./routes/rentalBookingRoutes');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_URI = process.env.DB_URI || 'mongodb://127.0.0.1:27017/Paw2';

// ---------- Middleware global ----------
app.use(logger);
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));
app.use(express.json());
app.use((req, res, next) => {
  req.body ??= {};
  next();
});

// ---------- Route dasar ----------
app.get('/', (req, res) => {
  res.send('Server Express.js berjalan!');
});
app.get('/health', (req, res) => {
  res.json({
    status: mongoose.connection.readyState === 1 ? 'ok' : 'database-disconnected',
    database: mongoose.connection.name || null,
  });
});

// ---------- Route per modul ----------
app.use('/cars', rentalmobilRoutes);
app.use('/rentals', rentalBookingRoutes);
app.use('/auth', authRoutes);
app.use('/users', userRoutes);

// ---------- Handler 404 dan error handler (paling bawah) ----------
app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  await mongoose.connect(DB_URI, { serverSelectionTimeoutMS: 5000 });
  console.log(`MongoDB terhubung: ${mongoose.connection.name}`);
  return app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error(`Backend tidak dijalankan karena MongoDB tidak dapat dihubungi: ${err.message}`);
    console.error('Pastikan layanan MongoDB aktif dan DB_URI mengarah ke instance MongoDB yang benar.');
    process.exitCode = 1;
  });
}

module.exports = app;
module.exports.startServer = startServer;