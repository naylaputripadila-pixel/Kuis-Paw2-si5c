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
    body: JSON.stringify({ platNomor: 'B 1234 TES', merek: 'Suzuki', model: 'Ertiga', tahun: '2024', hargaSewaPerHari: 450000 }),
  });
  assert.equal(response.status, 400);

  response = await fetch(`${baseUrl}/cars`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
  assert.equal(response.status, 200);
  const updated = await response.json();
  assert.equal(updated.hargaSewaPerHari, 500000);
  assert.equal(updated.lokasi.kota, 'Palembang');

  response = await fetch(`${baseUrl}/cars/${created.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 403);
});
