export const STUDENT_NPM = '2428240120';

export const rentalMobil = {
  path: '/cars',
  title: 'Armada rental',
  single: 'Mobil',
  endpoint: '/cars',
  writeRoles: ['admin', 'staf'],
  deleteRoles: ['admin'],
  fields: [
    { name: 'platNomor', label: 'Nomor polisi', required: true, placeholder: 'B 1234 ABC' },
    { name: 'merek', label: 'Merek', required: true, placeholder: 'Toyota' },
    { name: 'model', label: 'Model', required: true, placeholder: 'Avanza' },
    { name: 'tahun', label: 'Tahun', type: 'number', required: true, min: 1900, max: 2100 },
    { name: 'hargaSewaPerHari', label: 'Harga sewa per hari', type: 'number', required: true, min: 0 },
    { name: 'lokasi.kota', label: 'Kota cabang', required: true, placeholder: 'Palembang', minLength: 2 },
  ],
  columns: [
    { label: 'Mobil', render: (car) => `${car.merek} ${car.model}`, emphasis: true },
    { label: 'Nomor polisi', render: (car) => car.platNomor },
    { label: 'Tahun', render: (car) => car.tahun },
    { label: 'Kota cabang', render: (car) => car.lokasi?.kota || '—' },
    {
      label: 'Harga / hari',
      render: (car) => new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }).format(car.hargaSewaPerHari),
    },
  ],
};
