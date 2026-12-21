import { useState } from 'react';
import { api } from '../api.js';
import { useApi } from '../useApi.js';

export default function NewRentalDialog({ onClose, onCreated }) {
  const { data, loading: carsLoading, error: carsError } = useApi('/cars?limit=50&sort=merek');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const cars = Array.isArray(data) ? data : (data?.data || []);
  const today = new Date().toISOString().slice(0, 10);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const body = {
      carId: form.get('carId'),
      tanggalMulai: form.get('tanggalMulai'),
      tanggalSelesai: form.get('tanggalSelesai'),
      customer: {
        nama: form.get('nama'),
        nik: form.get('nik'),
        noTelepon: form.get('noTelepon'),
        email: form.get('email'),
        alamat: form.get('alamat'),
      },
    };

    setSaving(true);
    setFormError('');
    try {
      const created = await api('/rentals', { method: 'POST', body });
      onCreated(created);
    } catch (error) {
      setFormError(error.message || 'Permintaan sewa gagal disimpan.');
      setSaving(false);
    }
  }

  return (
    <div className="customer-modal-backdrop" onClick={() => !saving && onClose()}>
      <section className="customer-modal customer-booking-modal" role="dialog" aria-modal="true" aria-labelledby="new-rental-title" onClick={(event) => event.stopPropagation()}>
        <button className="customer-modal-close" onClick={() => !saving && onClose()} aria-label="Tutup" disabled={saving}>×</button>
        <span className="customer-eyebrow">INPUT PENYEWAAN CUSTOMER</span>
        <h2 id="new-rental-title">Tambah permintaan sewa</h2>
        <p className="customer-modal-muted">Isi data customer dan pilih kendaraan yang akan disewa.</p>
        {carsError && <div className="customer-form-error" role="alert">Gagal memuat armada: {carsError.message}</div>}
        {formError && <div className="customer-form-error" role="alert">{formError}</div>}
        <form onSubmit={submit} className="customer-booking-form">
          <div className="customer-form-grid">
            <label className="customer-form-wide">Mobil<select name="carId" required disabled={carsLoading || !cars.length}><option value="">{carsLoading ? 'Memuat armada…' : 'Pilih mobil'}</option>{cars.map((car) => <option key={car._id || car.id} value={car._id || car.id}>{car.merek} {car.model} · {car.platNomor} · {Number(car.hargaSewaPerHari).toLocaleString('id-ID')}/hari</option>)}</select></label>
            <label>Nama lengkap<input name="nama" autoComplete="name" minLength="2" maxLength="100" required /></label>
            <label>NIK (16 angka)<input name="nik" inputMode="numeric" pattern="[0-9]{16}" minLength="16" maxLength="16" required /></label>
            <label>Nomor telepon<input name="noTelepon" type="tel" autoComplete="tel" minLength="8" maxLength="20" placeholder="08xxxxxxxxxx" required /></label>
            <label>Email<input name="email" type="email" autoComplete="email" maxLength="254" required /></label>
            <label className="customer-form-wide">Alamat lengkap<textarea name="alamat" autoComplete="street-address" minLength="5" maxLength="300" rows="2" required /></label>
            <label>Tanggal mulai<input name="tanggalMulai" type="date" min={today} required /></label>
            <label>Tanggal selesai<input name="tanggalSelesai" type="date" min={today} required /></label>
          </div>
          <button className="customer-primary customer-submit" type="submit" disabled={saving || carsLoading || !cars.length}>{saving ? 'Menyimpan permintaan…' : 'Simpan permintaan sewa'} <span>→</span></button>
        </form>
        <small className="customer-modal-muted">Permintaan baru akan tercatat dengan status menunggu konfirmasi.</small>
      </section>
    </div>
  );
}
