require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const RentalMobil = require('./models/rentalmobilMongoModel');
const User = require('./models/userModel');
const rentalMobilDummyData = require('./data/rentalmobilDummyData');

async function seed() {
  if (!process.env.DB_URI) throw new Error('DB_URI belum dikonfigurasi');
  try {
    await mongoose.connect(process.env.DB_URI);
    const result = await RentalMobil.bulkWrite(rentalMobilDummyData.map((car) => ({
      updateOne: {
        filter: { platNomor: car.platNomor },
        update: {
          $setOnInsert: {
            platNomor: car.platNomor,
            merek: car.merek,
            model: car.model,
            tahun: car.tahun,
            hargaSewaPerHari: car.hargaSewaPerHari,
          },
          $set: { 'lokasi.kota': car.lokasi.kota },
        },
        upsert: true,
      },
    })));

    const adminPassword = await bcrypt.hash('adminrahasia', 10);
    const stafPassword = await bcrypt.hash('rahasia123', 10);
    await User.bulkWrite([
      {
        updateOne: {
          filter: { username: 'admin' },
          update: { $setOnInsert: { username: 'admin', password: adminPassword, role: 'admin' } },
          upsert: true,
        },
      },
      {
        updateOne: {
          filter: { username: 'staf1' },
          update: { $setOnInsert: { username: 'staf1', password: stafPassword, role: 'staf' } },
          upsert: true,
        },
      },
    ]);

    console.log(`Seed selesai: ${result.upsertedCount} mobil contoh baru ditambahkan (target ${rentalMobilDummyData.length} nomor polisi contoh). Data/akun lain tidak dihapus.`);
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
