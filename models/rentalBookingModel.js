const mongoose = require('mongoose');

const rentalBookingSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  carId: { type: mongoose.Schema.Types.ObjectId, ref: 'RentalMobil', required: true },
  car: {
    merek: { type: String, required: true },
    model: { type: String, required: true },
    platNomor: { type: String, required: true },
    hargaSewaPerHari: { type: Number, required: true, min: 0 },
  },
  tanggalMulai: { type: Date, required: true },
  tanggalSelesai: { type: Date, required: true },
  durasiHari: { type: Number, required: true, min: 1 },
  estimasiBiaya: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['menunggu', 'disetujui', 'ditolak', 'selesai'],
    default: 'menunggu',
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

rentalBookingSchema.index({ carId: 1, tanggalMulai: 1, tanggalSelesai: 1, status: 1 });

module.exports = mongoose.models.RentalBooking || mongoose.model('RentalBooking', rentalBookingSchema);