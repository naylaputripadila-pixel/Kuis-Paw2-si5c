const dummyCars = require('../data/rentalmobilDummyData');
let RentalMobil = dummyCars.map((car, index) => ({ id: index + 1, ...car }));
let nextId = RentalMobil.length + 1;

function getAll(merek, kota) {
  return RentalMobil.filter((mobil) => {
    const cocokMerek = !merek || mobil.merek.toLowerCase() === merek.toLowerCase();
    const cocokKota = !kota || mobil.lokasi?.kota.toLowerCase().includes(kota.toLowerCase());
    return cocokMerek && cocokKota;
  });
}

function getById(id) {
    return RentalMobil.find((m) => m.id === id);
}

function create(data) {
  const baru = { id: nextId++, ...data };
  RentalMobil.push(baru);
  return baru;
}

function update(id, data) {
  const index = RentalMobil.findIndex((m) => m.id === id);
  if (index === -1) return null;
  RentalMobil[index] = { ...RentalMobil[index], ...data, id };
  return RentalMobil[index];
}

function remove(id) {
  const index = RentalMobil.findIndex((m) => m.id === id);
  if (index === -1) return false;
  RentalMobil.splice(index, 1);
  return true;
}

module.exports = { getAll, getById, create, update, remove };