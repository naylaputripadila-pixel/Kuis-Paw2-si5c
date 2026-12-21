const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  nama: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  nik: { type: String, required: true, unique: true, trim: true, minlength: 16, maxlength: 16 },
  noTelepon: { type: String, required: true, trim: true, maxlength: 20 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  alamat: { type: String, required: true, trim: true, maxlength: 300 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.models.Customer || mongoose.model('Customer', customerSchema);