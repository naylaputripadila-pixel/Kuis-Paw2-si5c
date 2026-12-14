const mongoose = require('mongoose');

const rentalMobilSchema = new mongoose.Schema({
  platNomor: { type: String, required: [true, 'platNomor wajib diisi'], trim: true, unique: true },
  merek: { type: String, required: [true, 'merek wajib diisi'], trim: true },
  model: { type: String, required: [true, 'model wajib diisi'], trim: true },
  tahun: { type: Number, required: [true, 'tahun wajib diisi'], integer: true },
  hargaSewaPerHari: { type: Number, required: [true, 'hargaSewaPerHari wajib diisi'], min: 0 },
  lokasi: {
    kota: { type: String, trim: true },
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.models.RentalMobil ||
  mongoose.model('RentalMobil', rentalMobilSchema);
