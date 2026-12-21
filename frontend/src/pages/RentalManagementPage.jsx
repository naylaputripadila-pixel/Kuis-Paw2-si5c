import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useApi } from '../useApi.js';
import ErrorBox from '../components/ErrorBox.jsx';
import NewRentalDialog from '../components/NewRentalDialog.jsx';

const statusLabels = {
  menunggu: 'Menunggu',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  selesai: 'Selesai',
};

const money = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(Number(value) || 0);

function date(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export default function RentalManagementPage() {
  const { user, punyaRole } = useAuth();
  const { data, error, loading, reload } = useApi('/rentals');
  const [actionError, setActionError] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [showNewRental, setShowNewRental] = useState(false);
  const [notice, setNotice] = useState('');
  const bookings = Array.isArray(data) ? data : [];
  const canView = punyaRole('admin', 'staf');
  const isStaff = punyaRole('staf');
  const isAdmin = punyaRole('admin');
  const pending = bookings.filter((booking) => booking.status === 'menunggu').length;
  const active = bookings.filter((booking) => booking.status === 'disetujui').length;
  const uniqueCustomers = new Set(bookings.map((booking) => booking.customer?.nik).filter(Boolean)).size;

  async function changeStatus(booking, status) {
    setSavingId(booking._id || booking.id);
    setActionError(null);
    try {
      await api(`/rentals/${booking._id || booking.id}/status`, { method: 'PATCH', body: { status } });
      reload();
    } catch (reason) {
      setActionError(reason);
      if (reason.status === 409) reload();
    } finally {
      setSavingId(null);
    }
  }

  if (!canView) {
    return <div className="not-found"><span>403</span><h1>Akses khusus tim rental</h1><p>Data identitas customer hanya dapat dilihat staf atau admin.</p></div>;
  }

  return (
    <>
      <section className="page-intro">
        <div><div className="eyebrow">DATA CUSTOMER & PENYEWAAN</div><h1>Permintaan <span>sewa.</span></h1><p>{isStaff ? 'Input permintaan sewa customer untuk ditinjau admin.' : 'Tinjau ketersediaan mobil, lalu setujui atau tolak permintaan sewa.'}</p></div>
        {isStaff && <button className="button button-primary add-button" onClick={() => { setActionError(null); setShowNewRental(true); }}><span>＋</span> Tambah permintaan</button>}
      </section>

      <section className="stat-row" aria-label="Ringkasan penyewaan">
        <article className="stat-card"><span className="stat-icon fleet-icon">▣</span><div><span>Total permintaan</span><strong>{bookings.length}</strong></div><small>tersimpan</small></article>
        <article className="stat-card"><span className="stat-icon filter-icon">◷</span><div><span>Menunggu konfirmasi</span><strong>{pending}</strong></div><small>perlu ditinjau</small></article>
        <article className="stat-card"><span className="stat-icon user-icon">♙</span><div><span>Customer tercatat</span><strong>{uniqueCustomers}</strong></div><small>{active} sewa disetujui</small></article>
      </section>

      <section className="table-card">
        <div className="table-toolbar"><div><h2>Daftar permintaan sewa</h2><p>{isStaff ? 'Data customer dan permintaan yang menunggu keputusan admin.' : 'Periksa ketersediaan sebelum menyetujui permintaan.'}</p></div><span className="management-user">Akses: {user?.role}</span></div>
        <ErrorBox error={error || actionError} onClose={actionError ? () => setActionError(null) : undefined} />
        {loading ? <div className="empty-state"><span className="loader" /><span>Memuat data penyewaan…</span></div> : error ? (
          <div className="empty-state"><strong>Data penyewaan belum dapat dimuat</strong><span>Pastikan backend dan koneksi MongoDB aktif.</span><button className="button button-outline" onClick={reload}>Coba lagi</button></div>
        ) : !bookings.length ? (
          <div className="empty-state"><span className="empty-icon">▣</span><strong>Belum ada permintaan sewa</strong><span>{isStaff ? 'Tambahkan permintaan customer dari tombol di atas atau tunggu pengajuan dari halaman customer.' : 'Permintaan customer akan tampil di sini setelah dikirim.'}</span></div>
        ) : (
          <div className="table-scroll">
            <table className="rental-table">
              <thead><tr><th>Customer</th><th>Kontak</th><th>Mobil</th><th>Periode sewa</th><th>Estimasi</th><th>{isAdmin ? 'Keputusan' : 'Status'}</th></tr></thead>
              <tbody>{bookings.map((booking) => {
                const customer = booking.customer || {};
                const id = booking._id || booking.id;
                return <tr key={id}>
                  <td><strong className="booking-customer-name">{customer.nama || 'Customer'}</strong><small className="booking-subtext">NIK {customer.nik || '—'}</small><small className="booking-subtext">{customer.alamat || ''}</small></td>
                  <td><a className="booking-contact" href={customer.noTelepon ? `tel:${customer.noTelepon}` : undefined}>{customer.noTelepon || '—'}</a><small className="booking-subtext">{customer.email || '—'}</small></td>
                  <td><strong>{booking.car?.merek} {booking.car?.model}</strong><small className="booking-subtext">{booking.car?.platNomor || '—'}</small></td>
                  <td>{date(booking.tanggalMulai)} – {date(booking.tanggalSelesai)}<small className="booking-subtext">{booking.durasiHari} hari</small></td>
                  <td className="cell-emphasis">{money(booking.estimasiBiaya)}</td>
                  <td>{isAdmin && booking.status === 'menunggu' ? (
                    <div className="booking-action-group">
                      <button className="button button-primary small-button" disabled={savingId === id} onClick={() => changeStatus(booking, 'disetujui')}>{savingId === id ? 'Memproses…' : 'Setujui'}</button>
                      <button className="button button-danger small-button" disabled={savingId === id} onClick={() => changeStatus(booking, 'ditolak')}>Tolak</button>
                    </div>
                  ) : isAdmin && booking.status === 'disetujui' ? (
                    <button className="button button-outline small-button" disabled={savingId === id} onClick={() => changeStatus(booking, 'selesai')}>{savingId === id ? 'Memproses…' : 'Tandai dikembalikan'}</button>
                  ) : <span className={`booking-status-label status-${booking.status}`}>{statusLabels[booking.status] || booking.status}</span>}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>
        )}
      </section>
      <div className="table-note"><span className="note-dot" /> {isStaff ? 'Permintaan baru menunggu pemeriksaan admin sebelum mobil disewa.' : 'Persetujuan hanya berhasil jika mobil tidak memiliki penyewaan aktif pada tanggal yang sama.'}</div>
      {notice && <div className="customer-toast" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Tutup notifikasi">×</button></div>}
      {showNewRental && <NewRentalDialog onClose={() => setShowNewRental(false)} onCreated={(created) => { setShowNewRental(false); setNotice(`Permintaan sewa ${created.id} berhasil ditambahkan.`); reload(); }} />}
    </>
  );
}
