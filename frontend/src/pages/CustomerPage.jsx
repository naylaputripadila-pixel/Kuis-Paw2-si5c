import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';
import { STUDENT_NPM } from '../resources.jsx';

const money = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(Number(value) || 0);

const photos = [
  'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1000&q=85',
  'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1000&q=85',
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=85',
  'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1000&q=85',
];

export default function CustomerPage() {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('newest');
  const [detail, setDetail] = useState(null);
  const [booking, setBooking] = useState(null);
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let live = true;
    api('/cars?limit=50&sort=-createdAt')
      .then((result) => {
        if (live) setCars(Array.isArray(result) ? result : (result?.data || []));
      })
      .catch((reason) => {
        if (live) setError(reason.message || 'Gagal memuat kendaraan.');
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => { live = false; };
  }, []);

  const cities = useMemo(() => [...new Set(cars.map((car) => car.lokasi?.kota).filter(Boolean))].sort(), [cars]);
  const filtered = useMemo(() => cars
    .filter((car) => `${car.merek} ${car.model}`.toLowerCase().includes(keyword.toLowerCase()) &&
      (!city || (car.lokasi?.kota || '').toLowerCase() === city.toLowerCase()))
    .sort((a, b) => sort === 'cheap'
      ? a.hargaSewaPerHari - b.hargaSewaPerHari
      : sort === 'expensive'
        ? b.hargaSewaPerHari - a.hargaSewaPerHari
        : sort === 'oldest'
          ? new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
          : new Date(b.createdAt || 0) - new Date(a.createdAt || 0)),
  [cars, keyword, city, sort]);

  async function submitBooking(event) {
    event.preventDefault();
    if (!booking || submitting) return;
    const form = new FormData(event.currentTarget);
    const body = {
      carId: booking._id || booking.id,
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

    setSubmitting(true);
    setBookingError('');
    try {
      const result = await api('/rentals', { method: 'POST', body });
      setBooking(null);
      setNotice(`Permintaan sewa #${result.id} berhasil dikirim. Estimasi ${result.durasiHari} hari: ${money(result.estimasiBiaya)}. Status: menunggu konfirmasi.`);
    } catch (reason) {
      setBookingError(reason.message || 'Permintaan sewa belum dapat dikirim.');
    } finally {
      setSubmitting(false);
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <main className="customer-page">
      <header className="customer-nav">
        <Link to="/customer" className="customer-brand"><span>R</span><b>ruang<span>jalan</span></b></Link>
        <nav><a href="#armada">Armada</a><a href="#cara-sewa">Cara sewa</a><Link to="/login">Masuk staf/admin</Link></nav>
      </header>

      <section className="customer-hero">
        <div className="customer-hero-copy">
          <span className="customer-eyebrow">RENTAL MOBIL · PILIHAN PERJALANANMU</span>
          <h1>Perjalanan nyaman,<br /><em>dimulai dari sini.</em></h1>
          <p>Pilih kendaraan yang sesuai kebutuhan. Kirim permintaan sewa dan tim kami akan mengonfirmasi pesananmu.</p>
          <a className="customer-primary" href="#armada">Jelajahi armada <span>→</span></a>
          <div className="customer-trust"><span>✓</span> Data penyewaan tersimpan aman untuk proses konfirmasi</div>
        </div>
        <div className="customer-hero-art">
          <img src={photos[0]} alt="Mobil untuk perjalanan rental" />
          <div className="customer-floating"><b>Perjalanan lebih mudah</b><small>Pilih mobil favoritmu hari ini</small></div>
        </div>
      </section>

      <section className="customer-content" id="armada">
        <div className="customer-section-heading">
          <div><span className="customer-eyebrow">PILIH KENDARAAN</span><h2>Temukan mobil pilihanmu.</h2><p>Cari berdasarkan merek, kota cabang, atau harga sewa.</p></div>
          <span className="customer-count">{filtered.length} kendaraan</span>
        </div>
        <div className="customer-filters">
          <label className="customer-search">⌕ <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Cari merek atau model..." /></label>
          <select value={city} onChange={(event) => setCity(event.target.value)} aria-label="Filter kota"><option value="">Semua kota</option>{cities.map((name) => <option key={name}>{name}</option>)}</select>
          <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Urutkan armada"><option value="newest">Terbaru</option><option value="oldest">Terlama</option><option value="cheap">Harga termurah</option><option value="expensive">Harga termahal</option></select>
        </div>
        {loading && <div className="customer-state">Memuat daftar kendaraan...</div>}
        {error && <div className="customer-state customer-error">{error} Pastikan backend berjalan.</div>}
        {!loading && !error && !filtered.length && <div className="customer-state">Tidak ada kendaraan yang cocok.</div>}
        <div className="customer-grid">
          {filtered.map((car, index) => (
            <article className="customer-car-card" key={car._id || car.id || car.platNomor}>
              <div className="customer-car-photo"><img src={photos[index % photos.length]} alt={`${car.merek} ${car.model}`} /><span>Armada tersedia</span></div>
              <div className="customer-car-info">
                <div className="customer-car-title"><div><h3>{car.merek} {car.model}</h3><p>{car.tahun} · {car.lokasi?.kota || 'Lokasi belum diisi'}</p></div><span className="customer-car-icon">✦</span></div>
                <div className="customer-price">{money(car.hargaSewaPerHari)} <small>/ hari</small></div>
                <div className="customer-car-actions"><button className="customer-outline" onClick={() => setDetail(car)}>Detail</button><button className="customer-primary customer-small" onClick={() => { setBookingError(''); setBooking(car); }}>Ajukan sewa <span>→</span></button></div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="customer-how" id="cara-sewa">
        <span className="customer-eyebrow">MUDAH DAN PRAKTIS</span><h2>Ajukan penyewaan mobil</h2>
        <div className="customer-steps"><div><b>01</b><h3>Pilih kendaraan</h3><p>Cari mobil berdasarkan merek dan kota cabang.</p></div><div><b>02</b><h3>Isi data penyewa</h3><p>Masukkan identitas dan tanggal penggunaan kendaraan.</p></div><div><b>03</b><h3>Tunggu konfirmasi</h3><p>Tim rental akan meninjau dan mengonfirmasi permintaanmu.</p></div></div>
      </section>

      <footer className="customer-footer"><Link to="/customer" className="customer-brand"><span>R</span><b>ruang<span>jalan</span></b></Link><small>© {new Date().getFullYear()} Ruang Jalan Rental Management · NPM {STUDENT_NPM}</small></footer>

      {detail && <div className="customer-modal-backdrop" onClick={() => setDetail(null)}>
        <section className="customer-modal" onClick={(event) => event.stopPropagation()}>
          <button className="customer-modal-close" onClick={() => setDetail(null)} aria-label="Tutup">×</button>
          <span className="customer-eyebrow">DETAIL KENDARAAN</span><h2>{detail.merek} {detail.model}</h2>
          <dl><dt>Nomor polisi</dt><dd>{detail.platNomor}</dd><dt>Tahun</dt><dd>{detail.tahun}</dd><dt>Kota cabang</dt><dd>{detail.lokasi?.kota || '—'}</dd><dt>Harga sewa</dt><dd>{money(detail.hargaSewaPerHari)} / hari</dd></dl>
          <button className="customer-primary" onClick={() => { setDetail(null); setBookingError(''); setBooking(detail); }}>Ajukan sewa <span>→</span></button>
        </section>
      </div>}

      {booking && <div className="customer-modal-backdrop" onClick={() => !submitting && setBooking(null)}>
        <section className="customer-modal customer-booking-modal" onClick={(event) => event.stopPropagation()}>
          <button className="customer-modal-close" onClick={() => !submitting && setBooking(null)} aria-label="Tutup">×</button>
          <span className="customer-eyebrow">FORMULIR PERMINTAAN SEWA</span><h2>{booking.merek} {booking.model}</h2>
          <p className="customer-modal-muted">{money(booking.hargaSewaPerHari)} / hari · {booking.lokasi?.kota || 'Lokasi belum diisi'}</p>
          {bookingError && <div className="customer-form-error" role="alert">{bookingError}</div>}
          <form onSubmit={submitBooking} className="customer-booking-form">
            <div className="customer-form-grid">
              <label>Nama lengkap<input name="nama" autoComplete="name" minLength="2" maxLength="100" required /></label>
              <label>NIK (16 angka)<input name="nik" inputMode="numeric" pattern="[0-9]{16}" minLength="16" maxLength="16" required /></label>
              <label>Nomor telepon<input name="noTelepon" type="tel" autoComplete="tel" minLength="8" maxLength="20" placeholder="08xxxxxxxxxx" required /></label>
              <label>Email<input name="email" type="email" autoComplete="email" maxLength="254" required /></label>
              <label className="customer-form-wide">Alamat lengkap<textarea name="alamat" autoComplete="street-address" minLength="5" maxLength="300" rows="2" required /></label>
              <label>Tanggal mulai<input name="tanggalMulai" type="date" min={today} required /></label>
              <label>Tanggal selesai<input name="tanggalSelesai" type="date" min={today} required /></label>
            </div>
            <button className="customer-primary customer-submit" type="submit" disabled={submitting}>{submitting ? 'Mengirim permintaan…' : 'Kirim permintaan sewa'} <span>→</span></button>
          </form>
          <small className="customer-modal-muted">Data customer digunakan untuk konfirmasi penyewaan. Permintaan berstatus menunggu sampai ditinjau oleh tim rental.</small>
        </section>
      </div>}

      {notice && <div className="customer-toast" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Tutup notifikasi">×</button></div>}
    </main>
  );
}
