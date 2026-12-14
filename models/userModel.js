const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, minlength: 3, trim: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['staf', 'admin'], default: 'staf' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
