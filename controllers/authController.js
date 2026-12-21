const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const mongoose = require('mongoose');
const { errorHttp } = require('../middlewares/errorHandler');

let inMemoryUsers = [];
let nextUserId = 1;
const isMongoConnected = () => mongoose.connection.readyState === 1;

async function findUser(username) {
  const normalized = username.toLowerCase();
  if (isMongoConnected()) return User.findOne({ username: normalized });
  return inMemoryUsers.find((user) => user.username === normalized) || null;
}

exports.getInMemoryUsers = () => inMemoryUsers;

exports.register = async (req, res) => {
  const { username, password, nama = '', noTelepon = '', alamat = '' } = req.body;
  if (typeof password !== 'string' || password.length < 8) {
    throw errorHttp(400, 'password wajib diisi, minimal 8 karakter');
  }
  if (Buffer.byteLength(password) > 72) {
    throw errorHttp(400, 'password maksimal 72 byte');
  }
  if (typeof username !== 'string' || username.trim().length < 3) {
    throw errorHttp(400, 'username minimal 3 karakter');
  }

  const normalized = username.trim().toLowerCase();
  if (await findUser(normalized)) throw errorHttp(409, 'Nilai username sudah dipakai');

  const hashed = await bcrypt.hash(password, 10);
  let user;
  if (isMongoConnected()) {
    user = await User.create({
      username: normalized,
      password: hashed,
      nama: typeof nama === 'string' ? nama.trim() : '',
      noTelepon: typeof noTelepon === 'string' ? noTelepon.trim() : '',
      alamat: typeof alamat === 'string' ? alamat.trim() : '',
    });
  } else {
    user = {
      _id: String(nextUserId++),
      username: normalized,
      password: hashed,
      nama: typeof nama === 'string' ? nama.trim() : '',
      noTelepon: typeof noTelepon === 'string' ? noTelepon.trim() : '',
      alamat: typeof alamat === 'string' ? alamat.trim() : '',
      role: 'staf',
      createdAt: new Date(),
    };
    inMemoryUsers.push(user);
  }
  res.status(201).json({
    id: String(user._id),
    username: user.username,
    nama: user.nama,
    noTelepon: user.noTelepon,
    alamat: user.alamat,
    role: user.role,
  });
};

exports.login = async (req, res) => {
  const { username, password } = req.body;
  if (typeof username !== 'string' || typeof password !== 'string') {
    throw errorHttp(400, 'username dan password wajib diisi');
  }
  const user = await findUser(username);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw errorHttp(401, 'Username atau password salah');
  }

  if (!process.env.JWT_SECRET) throw errorHttp(500, 'Konfigurasi JWT belum tersedia');
  const token = jwt.sign(
    { id: String(user._id), username: user.username, role: user.role || 'staf' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
  );
  res.json({ token });
};

exports.me = (req, res) => {
  res.json({
    id: req.user.id,
    username: req.user.username,
    role: req.user.role,
    berlakuSampai: new Date(req.user.exp * 1000),
  });
};
