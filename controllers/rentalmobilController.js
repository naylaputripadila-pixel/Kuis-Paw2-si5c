const RentalMobilModel = require('../models/rentalmobilModel');
const RentalMobilMongo = require('../models/rentalmobilMongoModel');
const mongoose = require('mongoose');
const { errorHttp } = require('../middlewares/errorHandler');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseId(value) {
  if (!/^\d+$/.test(value)) return NaN;
  return Number(value);
}

const isMongoConnected = () => mongoose.connection.readyState === 1;

exports.getAll = async (req, res) => {
  if (!isMongoConnected()) {
    const data = RentalMobilModel.getAll(req.query.merek, req.query.kota);
    return res.json(data);
  }

  const filter = {};
  if (req.query.merek) filter.merek = new RegExp(`^${escapeRegex(String(req.query.merek))}$`, 'i');
  if (req.query.kota) filter['lokasi.kota'] = new RegExp(escapeRegex(String(req.query.kota)), 'i');

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const sortField = String(req.query.sort || '-createdAt').replace(/^-/, '');
  if (!['platNomor', 'merek', 'model', 'tahun', 'hargaSewaPerHari', 'createdAt', 'lokasi.kota'].includes(sortField)) {
    throw errorHttp(400, 'Parameter sort tidak valid');
  }
  const sort = { [sortField]: String(req.query.sort || '-createdAt').startsWith('-') ? -1 : 1, _id: 1 };

  let select = '';
  if (req.query.fields) {
    const fields = String(req.query.fields).split(',').map((field) => field.trim());
    if (!fields.every((field) => ['platNomor', 'merek', 'model', 'tahun', 'hargaSewaPerHari', 'createdAt', 'lokasi.kota'].includes(field))) {
      throw errorHttp(400, 'Parameter fields tidak valid');
    }
    select = fields.join(' ');
  }

  const [data, total] = await Promise.all([
    RentalMobilMongo.find(filter).select(select).sort(sort).skip((page - 1) * limit).limit(limit),
    RentalMobilMongo.countDocuments(filter),
  ]);
  res.json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
};

exports.getById = async (req, res, next) => {
  if (isMongoConnected()) {
    let data;
    try {
      data = await RentalMobilMongo.findById(req.params.id);
    } catch (err) {
      return next(err);
    }
    if (!data) return next(errorHttp(404, 'Data tidak ditemukan'));
    return res.json(data);
  }

  const id = parseId(req.params.id);
  if (!Number.isInteger(id)) return next(errorHttp(400, 'ID harus berupa angka'));
  const data = RentalMobilModel.getById(id);
  if (!data) return next(errorHttp(404, 'Data tidak ditemukan'));
  res.json(data);
};

exports.create = async (req, res, next) => {
  const { platNomor, merek, model, tahun, hargaSewaPerHari, lokasi } = req.body;
  if (!platNomor || !merek || !model || tahun == null || hargaSewaPerHari == null) {
    return next(errorHttp(400, 'Semua field wajib diisi'));
  }
  if (!Number.isInteger(tahun)) return next(errorHttp(400, 'tahun harus berupa angka'));
  if (!Number.isInteger(hargaSewaPerHari) || hargaSewaPerHari < 0) {
    return next(errorHttp(400, 'hargaSewaPerHari harus berupa angka non-negatif'));
  }
  if (lokasi !== undefined &&
      (!lokasi || typeof lokasi.kota !== 'string' || !lokasi.kota.trim())) {
    return next(errorHttp(400, 'lokasi.kota wajib berupa teks jika lokasi dikirim'));
  }

  if (isMongoConnected()) {
    const baru = await RentalMobilMongo.create({ platNomor, merek, model, tahun, hargaSewaPerHari, lokasi });
    return res.status(201).json(baru);
  }
  const baru = RentalMobilModel.create({ platNomor, merek, model, tahun, hargaSewaPerHari, lokasi });
  res.status(201).json(baru);
};

exports.update = async (req, res, next) => {
  if (!req.body || Object.keys(req.body).length === 0) {
    return next(errorHttp(400, 'Data yang diperbarui tidak boleh kosong'));
  }
  if (req.body.tahun != null && !Number.isInteger(req.body.tahun)) {
    return next(errorHttp(400, 'tahun harus berupa angka'));
  }
  if (req.body.hargaSewaPerHari != null &&
      (!Number.isInteger(req.body.hargaSewaPerHari) || req.body.hargaSewaPerHari < 0)) {
    return next(errorHttp(400, 'hargaSewaPerHari harus berupa angka non-negatif'));
  }
  if (req.body.lokasi !== undefined &&
      (!req.body.lokasi || typeof req.body.lokasi.kota !== 'string' || !req.body.lokasi.kota.trim())) {
    return next(errorHttp(400, 'lokasi.kota wajib berupa teks jika lokasi dikirim'));
  }

  const data = {};
  ['platNomor', 'merek', 'model', 'tahun', 'hargaSewaPerHari', 'lokasi'].forEach((field) => {
    if (req.body[field] !== undefined) data[field] = req.body[field];
  });
  if (Object.keys(data).length === 0) return next(errorHttp(400, 'Field yang diperbarui tidak valid'));

  if (isMongoConnected()) {
    const hasil = await RentalMobilMongo.findByIdAndUpdate(req.params.id, data, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!hasil) return next(errorHttp(404, 'Data tidak ditemukan'));
    return res.json(hasil);
  }
  const id = parseId(req.params.id);
  if (!Number.isInteger(id)) return next(errorHttp(400, 'ID harus berupa angka'));
  const hasil = RentalMobilModel.update(id, data);
  if (!hasil) return next(errorHttp(404, 'Data tidak ditemukan'));
  res.json(hasil);
};

exports.remove = async (req, res, next) => {
  if (isMongoConnected()) {
    const berhasil = await RentalMobilMongo.findByIdAndDelete(req.params.id);
    if (!berhasil) return next(errorHttp(404, 'Data tidak ditemukan'));
    return res.status(204).send();
  }
  const id = parseId(req.params.id);
  if (!Number.isInteger(id)) return next(errorHttp(400, 'ID harus berupa angka'));
  const berhasil = RentalMobilModel.remove(id);
  if (!berhasil) return next(errorHttp(404, 'Data tidak ditemukan'));
  res.status(204).send();
};