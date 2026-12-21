const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.CORS_ORIGIN = '*';
process.env.JWT_SECRET = 'test-jwt-secret-minimal-32-karakter';

const app = require('../app');

test('RESTful rental car API', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  t.after(() => server.close());

  let response = await fetch(`${baseUrl}/cars`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).length, 25);

  response = await fetch(`${baseUrl}/cars?merek=toyota`);
  assert.equal(response.status, 200);
  assert.equal((await response.json())[0].merek, 'Toyota');

  response = await fetch(`${baseUrl}/cars?kota=palembang`);
  assert.equal(response.status, 200);
  assert.ok((await response.json()).every((car) => car.lokasi.kota === 'Palembang'));

  response = await fetch(`${baseUrl}/cars/99`);
  assert.equal(response.status, 404);

  response = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'staf-test', password: 'rahasia123' }),
  });
  assert.equal(response.status, 201);

  response = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'staf-test', password: 'rahasia123' }),
  });
  assert.equal(response.status, 200);
  const { token } = await response.json();
  const adminToken = jwt.sign(
    { id: 'admin-test', username: 'admin-test', role: 'admin' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1h' }
  );

  response = await fetch(`${baseUrl}/auth/me`);
  assert.equal(response.status, 401);

  response = await fetch(`${baseUrl}/auth/me`, {
    headers: { Authorization: 'Bearer token-salah' },
  });
  assert.equal(response.status, 401);

  const expiredToken = jwt.sign(
    { id: 'expired-test', username: 'staf-test', role: 'staf' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '-1s' }
  );
  response = await fetch(`${baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${expiredToken}` },
  });
  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, 'Token kedaluwarsa');

  response = await fetch(`${baseUrl}/cars`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ platNomor: 'B 1234 TES', merek: 'Suzuki', model: 'Ertiga', tahun: 2024, hargaSewaPerHari: 450000, lokasi: { kota: 'Palembang' } }),
  });
  assert.equal(response.status, 401);

  response = await fetch(`${baseUrl}/cars`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ platNomor: 'B 1234 TES', merek: 'Suzuki', model: 'Ertiga', tahun: 2024, hargaSewaPerHari: 450000, lokasi: { kota: 'Palembang' } }),
  });
  assert.equal(response.status, 403);

  response = await fetch(`${baseUrl}/cars`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ platNomor: 'B 1234 TES', merek: 'Suzuki', model: 'Ertiga', tahun: '2024', hargaSewaPerHari: 450000 }),
  });
  assert.equal(response.status, 400);

  response = await fetch(`${baseUrl}/cars`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ platNomor: 'B 1234 TES', merek: 'Suzuki', model: 'Ertiga', tahun: 2024, hargaSewaPerHari: 450000, lokasi: { kota: 'Palembang' } }),
  });
  assert.equal(response.status, 201);
  const created = await response.json();
  assert.equal(created.lokasi.kota, 'Palembang');

  response = await fetch(`${baseUrl}/cars/${created.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ hargaSewaPerHari: 500000 }),
  });
  assert.equal(response.status, 403);

  response = await fetch(`${baseUrl}/cars/${created.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ hargaSewaPerHari: 500000 }),
  });
  assert.equal(response.status, 200);
  const updated = await response.json();
  assert.equal(updated.hargaSewaPerHari, 500000);
  assert.equal(updated.lokasi.kota, 'Palembang');

  const start = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const end = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  response = await fetch(`${baseUrl}/rentals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      carId: created.id,
      tanggalMulai: start,
      tanggalSelesai: end,
      customer: {
        nama: 'Customer Test',
        nik: '1234567890123456',
        noTelepon: '081234567890',
        email: 'customer@example.com',
        alamat: 'Jl. Contoh Nomor 12',
      },
    }),
  });
  assert.equal(response.status, 403);

  response = await fetch(`${baseUrl}/rentals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      carId: created.id,
      tanggalMulai: start,
      tanggalSelesai: end,
      customer: {
        nama: 'Customer Test',
        nik: '1234567890123456',
        noTelepon: '081234567890',
        email: 'customer@example.com',
        alamat: 'Jl. Contoh Nomor 12',
      },
    }),
  });
  assert.equal(response.status, 201);
  const rental = await response.json();
  assert.equal(rental.status, 'menunggu');
  assert.equal(rental.durasiHari, 2);

  response = await fetch(`${baseUrl}/rentals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      carId: created.id,
      tanggalMulai: start,
      tanggalSelesai: end,
      customer: {
        nama: 'Customer Kedua',
        nik: '1234567890123457',
        noTelepon: '081234567891',
        email: 'customer2@example.com',
        alamat: 'Jl. Contoh Nomor 14',
      },
    }),
  });
  assert.equal(response.status, 201);
  const secondRental = await response.json();

  response = await fetch(`${baseUrl}/rentals`);
  assert.equal(response.status, 401);

  response = await fetch(`${baseUrl}/rentals`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 200);
  const rentals = await response.json();
  assert.equal(rentals.length, 2);
  assert.ok(rentals.some((item) => item.customer.nik === '1234567890123456'));

  response = await fetch(`${baseUrl}/rentals`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).length, 2);

  response = await fetch(`${baseUrl}/rentals/${rental.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'disetujui' }),
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, 'disetujui');

  response = await fetch(`${baseUrl}/rentals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      carId: created.id,
      tanggalMulai: start,
      tanggalSelesai: end,
      customer: {
        nama: 'Customer Ketiga',
        nik: '1234567890123458',
        noTelepon: '081234567892',
        email: 'customer3@example.com',
        alamat: 'Jl. Contoh Nomor 16',
      },
    }),
  });
  assert.equal(response.status, 409);

  response = await fetch(`${baseUrl}/rentals/${secondRental.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'disetujui' }),
  });
  assert.equal(response.status, 409);
  assert.match((await response.json()).message, /belum dikembalikan/);

  response = await fetch(`${baseUrl}/rentals`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const afterConflict = await response.json();
  assert.equal(afterConflict.find((item) => item.id === secondRental.id).status, 'ditolak');

  response = await fetch(`${baseUrl}/rentals/${secondRental.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status: 'ditolak' }),
  });
  assert.equal(response.status, 403);

  response = await fetch(`${baseUrl}/rentals/${rental.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'selesai' }),
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, 'selesai');

  response = await fetch(`${baseUrl}/rentals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      carId: created.id,
      tanggalMulai: start,
      tanggalSelesai: end,
      customer: {
        nama: 'Customer Setelah Kembali',
        nik: '1234567890123459',
        noTelepon: '081234567893',
        email: 'customer4@example.com',
        alamat: 'Jl. Contoh Nomor 18',
      },
    }),
  });
  assert.equal(response.status, 201);

  response = await fetch(`${baseUrl}/cars/${created.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 403);
});
