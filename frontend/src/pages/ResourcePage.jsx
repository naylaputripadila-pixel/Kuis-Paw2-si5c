
export const STUDENT_NPM = '2428240120';

export const rentalMobil = {
  path: '/cars',
  title: 'Armada rental',
  single: 'Mobil',
  endpoint: '/cars',
  writeRoles: ['admin', 'staf'],
  deleteRoles: ['admin'],

  fields: [
    // DATA MOBIL
    { name: 'platNomor', label: 'Nomor polisi', required: true, placeholder: 'B 1234 ABC' },
    { name: 'merek', label: 'Merek', required: true, placeholder: 'Toyota' },
    { name: 'model', label: 'Model', required: true, placeholder: 'Avanza' },
    { name: 'tahun', label: 'Tahun', type: 'number', required: true, min: 1900, max: 2100 },
    { name: 'hargaSewaPerHari', label: 'Harga sewa per hari', type: 'number', required: true, min: 0 },
    { name: 'lokasi.kota', label: 'Kota cabang', required: true, placeholder: 'Palembang' },

    // DATA PELANGGAN
    { name: 'pelanggan.nama', label: 'Nama lengkap pelanggan', required: true, placeholder: 'Nama pelanggan' },
    { name: 'pelanggan.nik', label: 'NIK pelanggan', required: true, placeholder: 'Masukkan 16 digit NIK', minLength: 16, maxLength: 16 },
    { name: 'pelanggan.noHp', label: 'Nomor HP pelanggan', required: true, placeholder: '08xxxxxxxxxx' },
    { name: 'pelanggan.email', label: 'Email pelanggan', type: 'email', required: true, placeholder: 'nama@email.com' },
    { name: 'pelanggan.alamat', label: 'Alamat pelanggan', required: true, placeholder: 'Alamat lengkap' },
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


const save = async (values) => {
  const item = form?.item;
  const body = {};

  config.fields.forEach((field) => {
    const value = getValue(values, field.name);

    if (value === undefined || value === null) return;

    const cleanValue = String(value).trim();

    if (cleanValue === '') return;

    setValue(
      body,
      field.name,
      field.type === 'number' ? Number(cleanValue) : cleanValue
    );
  });

  await api(item ? `${config.endpoint}/${getId(item)}` : config.endpoint, {
    method: item ? 'PUT' : 'POST',
    body,
  });

  setForm(null);
  setActionError(null);
  reload();
};
