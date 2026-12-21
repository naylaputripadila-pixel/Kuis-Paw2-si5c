const mongoose = require('mongoose');
const Customer = require('../models/customerModel');
const RentalBooking = require('../models/rentalBookingModel');
const RentalMobil = require('../models/rentalmobilMongoModel');
const RentalMobilMemory = require('../models/rentalmobilModel');
const { errorHttp } = require('../middlewares/errorHandler');

const statuses = ['menunggu', 'disetujui', 'ditolak', 'selesai'];
const memoryCustomers = new Map();
const memoryBookings = [];
let nextMemoryId = 1;

const isMongoConnected = () => mongoose.connection.readyState === 1;

function parseRentalDates(startValue, endValue) {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (typeof startValue !== 'string' || typeof endValue !== 'string' ||
      !datePattern.test(startValue) || !datePattern.test(endValue)) {
    throw errorHttp(400, 'Tanggal mulai dan selesai wajib memakai format YYYY-MM-DD');
  }

  const start = new Date(`${startValue}T00:00:00.000Z`);
  const end = new Date(`${endValue}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) ||
      start.toISOString().slice(0, 10) !== startValue || end.toISOString().slice(0, 10) !== endValue) {
    throw errorHttp(400, 'Tanggal sewa tidak valid');
  }
  if (end <= start) throw errorHttp(400, 'Tanggal selesai harus setelah tanggal mulai');

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (start < today) throw errorHttp(400, 'Tanggal mulai tidak boleh di masa lalu');

  return { start, end, days: Math.ceil((end - start) / 86400000) };
}

function validateCustomer(input) {
  if (!input || typeof input !== 'object') throw errorHttp(400, 'Data customer wajib diisi');
  const customer = {
    nama: typeof input.nama === 'string' ? input.nama.trim() : '',
    nik: typeof input.nik === 'string' ? input.nik.trim() : '',
    noTelepon: typeof input.noTelepon === 'string' ? input.noTelepon.trim() : '',
    email: typeof input.email === 'string' ? input.email.trim().toLowerCase() : '',
    alamat: typeof input.alamat === 'string' ? input.alamat.trim() : '',
  };

  if (customer.nama.length < 2 || customer.nama.length > 100) {
    throw errorHttp(400, 'Nama customer harus terdiri dari 2–100 karakter');
  }
  if (!/^\d{16}$/.test(customer.nik)) throw errorHttp(400, 'NIK harus terdiri dari 16 angka');
  if (!/^[\d+()\-\s]{8,20}$/.test(customer.noTelepon)) throw errorHttp(400, 'Nomor telepon tidak valid');
  if (customer.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
    throw errorHttp(400, 'Email customer tidak valid');
  }
  if (customer.alamat.length < 5 || customer.alamat.length > 300) {
    throw errorHttp(400, 'Alamat harus terdiri dari 5–300 karakter');
  }
  return customer;
}

async function findCar(id) {
  if (isMongoConnected()) {
    if (!mongoose.isValidObjectId(id)) throw errorHttp(404, 'Mobil tidak ditemukan');
    const car = await RentalMobil.findById(id);
    if (!car) throw errorHttp(404, 'Mobil tidak ditemukan');
    return car;
  }
  const numericId = Number(id);
  const car = Number.isInteger(numericId) ? RentalMobilMemory.getById(numericId) : null;
  if (!car) throw errorHttp(404, 'Mobil tidak ditemukan');
  return car;
}

exports.create = async (req, res) => {
  if (req.user?.role === 'admin') throw errorHttp(403, 'Admin hanya dapat melihat data penyewaan');
  const { carId, tanggalMulai, tanggalSelesai } = req.body;
  if (carId === undefined || carId === null || String(carId).trim() === '') {
    throw errorHttp(400, 'Mobil yang akan disewa wajib dipilih');
  }

  const customerData = validateCustomer(req.body.customer);
  const { start, end, days } = parseRentalDates(tanggalMulai, tanggalSelesai);
  const car = await findCar(String(carId));

  const carSnapshot = {
    merek: car.merek,
    model: car.model,
    platNomor: car.platNomor,
    hargaSewaPerHari: car.hargaSewaPerHari,
  };

  if (isMongoConnected()) {
    const conflict = await RentalBooking.exists({
      carId: car._id,
      status: 'disetujui',
      tanggalMulai: { $lte: end },
      tanggalSelesai: { $gte: start },
    });
    if (conflict) throw errorHttp(409, 'Mobil sudah memiliki permintaan sewa pada tanggal tersebut');

    const customer = await Customer.findOneAndUpdate(
      { nik: customerData.nik },
      { $set: { ...customerData, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    );
    const booking = await RentalBooking.create({
      customer: customer._id,
      carId: car._id,
      car: carSnapshot,
      tanggalMulai: start,
      tanggalSelesai: end,
      durasiHari: days,
      estimasiBiaya: days * car.hargaSewaPerHari,
    });
    return res.status(201).json({
      id: String(booking._id),
      customerId: String(customer._id),
      status: booking.status,
      durasiHari: booking.durasiHari,
      estimasiBiaya: booking.estimasiBiaya,
      mobil: `${car.merek} ${car.model}`,
    });
  }

  const overlap = memoryBookings.some((booking) =>
    String(booking.carId) === String(carId) &&
    booking.status === 'disetujui' &&
    booking.tanggalMulai <= end && booking.tanggalSelesai >= start
  );
  if (overlap) throw errorHttp(409, 'Mobil sudah memiliki permintaan sewa pada tanggal tersebut');

  let customer = memoryCustomers.get(customerData.nik);
  if (!customer) {
    customer = { id: String(memoryCustomers.size + 1), ...customerData, createdAt: new Date() };
  } else {
    customer = { ...customer, ...customerData, updatedAt: new Date() };
  }
  memoryCustomers.set(customerData.nik, customer);
  const booking = {
    id: String(nextMemoryId++),
    customer: { ...customer },
    carId: String(carId),
    car: carSnapshot,
    tanggalMulai: start,
    tanggalSelesai: end,
    durasiHari: days,
    estimasiBiaya: days * car.hargaSewaPerHari,
    status: 'menunggu',
    createdAt: new Date(),
  };
  memoryBookings.unshift(booking);
  res.status(201).json({
    id: booking.id,
    customerId: customer.id,
    status: booking.status,
    durasiHari: booking.durasiHari,
    estimasiBiaya: booking.estimasiBiaya,
    mobil: `${car.merek} ${car.model}`,
  });
};

exports.getAll = async (req, res) => {
  const filter = {};
  if (req.query.status) {
    if (!statuses.includes(req.query.status)) throw errorHttp(400, 'Status penyewaan tidak valid');
    filter.status = req.query.status;
  }

  if (isMongoConnected()) {
    const bookings = await RentalBooking.find(filter)
      .populate('customer', 'nama nik noTelepon email alamat')
      .sort({ createdAt: -1 });
    return res.json(bookings);
  }

  const bookings = memoryBookings.filter((booking) => !filter.status || booking.status === filter.status);
  res.json(bookings);
};

exports.updateStatus = async (req, res, next) => {
  const { status } = req.body;
  if (!statuses.includes(status)) return next(errorHttp(400, 'Status harus menunggu, disetujui, ditolak, atau selesai'));

  if (isMongoConnected()) {
    try {
      const current = await RentalBooking.findById(req.params.id);
      if (!current) return next(errorHttp(404, 'Data penyewaan tidak ditemukan'));
      const allowedTransition = (current.status === 'menunggu' && ['disetujui', 'ditolak'].includes(status)) ||
        (current.status === 'disetujui' && status === 'selesai');
      if (!allowedTransition) return next(errorHttp(400, 'Perubahan status tidak diizinkan'));

      if (status === 'disetujui') {
        const conflict = await RentalBooking.exists({
          _id: { $ne: current._id },
          carId: current.carId,
          status: 'disetujui',
          tanggalMulai: { $lte: current.tanggalSelesai },
          tanggalSelesai: { $gte: current.tanggalMulai },
        });
        if (conflict) {
          await RentalBooking.findByIdAndUpdate(current._id, {
            $set: { status: 'ditolak', updatedAt: new Date() },
          });
          return next(errorHttp(409, 'Permintaan ditolak: mobil masih disewa pada tanggal tersebut dan belum dikembalikan'));
        }
      }

      const booking = await RentalBooking.findByIdAndUpdate(
        req.params.id,
        { $set: { status, updatedAt: new Date() } },
        { returnDocument: 'after', runValidators: true }
      ).populate('customer', 'nama nik noTelepon email alamat');
      if (!booking) return next(errorHttp(404, 'Data penyewaan tidak ditemukan'));
      return res.json(booking);
    } catch (error) {
      return next(error);
    }
  }

  const booking = memoryBookings.find((item) => item.id === String(req.params.id));
  if (!booking) return next(errorHttp(404, 'Data penyewaan tidak ditemukan'));

  const allowedTransition = (booking.status === 'menunggu' && ['disetujui', 'ditolak'].includes(status)) ||
    (booking.status === 'disetujui' && status === 'selesai');
  if (!allowedTransition) return next(errorHttp(400, 'Perubahan status tidak diizinkan'));

  if (status === 'disetujui') {
    const conflict = memoryBookings.some((other) =>
      other.id !== booking.id &&
      String(other.carId) === String(booking.carId) &&
      other.status === 'disetujui' &&
      other.tanggalMulai <= booking.tanggalSelesai &&
      other.tanggalSelesai >= booking.tanggalMulai
    );
    if (conflict) {
      booking.status = 'ditolak';
      booking.updatedAt = new Date();
      return next(errorHttp(409, 'Permintaan ditolak: mobil masih disewa pada tanggal tersebut dan belum dikembalikan'));
    }
  }

  booking.status = status;
  booking.updatedAt = new Date();
  res.json(booking);
};