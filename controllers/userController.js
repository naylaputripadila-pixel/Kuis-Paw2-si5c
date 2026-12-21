const mongoose = require('mongoose');
const User = require('../models/userModel');
const { getInMemoryUsers } = require('./authController');
const { errorHttp } = require('../middlewares/errorHandler');

const isMongoConnected = () => mongoose.connection.readyState === 1;

function sanitizeUser(user) {
  if (!user) return null;
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete obj.password;
  return obj;
}

exports.getAll = async (req, res) => {
  if (!isMongoConnected()) {
    const users = getInMemoryUsers().map(sanitizeUser);
    return res.json(users);
  }

  const filter = {};
  if (req.query.role) filter.role = req.query.role;

  const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
  res.json(users);
};

exports.getById = async (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return next(errorHttp(403, 'Akses ditolak'));
  }

  if (isMongoConnected()) {
    try {
      const user = await User.findById(req.params.id).select('-password');
      if (!user) return next(errorHttp(404, 'User tidak ditemukan'));
      return res.json(user);
    } catch (err) {
      return next(err);
    }
  }

  const user = getInMemoryUsers().find((u) => String(u._id) === String(req.params.id));
  if (!user) return next(errorHttp(404, 'User tidak ditemukan'));
  res.json(sanitizeUser(user));
};

exports.update = async (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return next(errorHttp(403, 'Akses ditolak'));
  }

  const allowedFields = ['nama', 'noTelepon', 'alamat'];
  if (req.user.role === 'admin') {
    allowedFields.push('role');
  }

  const data = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) data[field] = req.body[field];
  });

  if (Object.keys(data).length === 0) {
    return next(errorHttp(400, 'Tidak ada field valid yang diperbarui'));
  }

  if (data.role && !['customer', 'staf', 'admin'].includes(data.role)) {
    return next(errorHttp(400, 'Role tidak valid (customer, staf, atau admin)'));
  }

  if (isMongoConnected()) {
    try {
      const updated = await User.findByIdAndUpdate(req.params.id, data, {
        returnDocument: 'after',
        runValidators: true,
      }).select('-password');
      if (!updated) return next(errorHttp(404, 'User tidak ditemukan'));
      return res.json(updated);
    } catch (err) {
      return next(err);
    }
  }

  const users = getInMemoryUsers();
  const idx = users.findIndex((u) => String(u._id) === String(req.params.id));
  if (idx === -1) return next(errorHttp(404, 'User tidak ditemukan'));
  users[idx] = { ...users[idx], ...data };
  res.json(sanitizeUser(users[idx]));
};

exports.remove = async (req, res, next) => {
  if (isMongoConnected()) {
    try {
      const deleted = await User.findByIdAndDelete(req.params.id);
      if (!deleted) return next(errorHttp(404, 'User tidak ditemukan'));
      return res.status(204).send();
    } catch (err) {
      return next(err);
    }
  }

  const users = getInMemoryUsers();
  const idx = users.findIndex((u) => String(u._id) === String(req.params.id));
  if (idx === -1) return next(errorHttp(404, 'User tidak ditemukan'));
  users.splice(idx, 1);
  res.status(204).send();
};
