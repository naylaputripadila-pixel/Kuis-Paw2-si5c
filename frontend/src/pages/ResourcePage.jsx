
import { useMemo, useState } from 'react';
import { api, qs } from '../api.js';
import { useApi } from '../useApi.js';
import { useAuth } from '../auth.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import FormDialog from '../components/FormDialog.jsx';
import Pagination from '../components/Pagination.jsx';

const PAGE_SIZE = 10;

function valueAt(source, path) {
  return path.split('.').reduce((value, key) => value?.[key], source);
}

function setValue(source, path, value) {
  const [key, ...rest] = path.split('.');
  if (!rest.length) return { ...source, [key]: value };
  return { ...source, [key]: setValue(source[key] || {}, rest.join('.'), value) };
}

function getId(item) {
  return item._id || item.id;
}

function initialValues(config, item) {
  return config.fields.reduce((values, field) => {
    const value = valueAt(item || {}, field.name);
    return value == null ? values : setValue(values, field.name, String(value));
  }, {});
}

export default function ResourcePage({ config }) {
  const [keyword, setKeyword] = useState('');
  const [city, setCity] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [actionError, setActionError] = useState(null);
  const { user, punyaRole } = useAuth();
  const query = useMemo(() => qs({ limit: 50, sort: '-createdAt' }), []);
  const { data, error, loading, reload } = useApi(`${config.endpoint}${query}`);

  const cars = Array.isArray(data) ? data : (data?.data || []);
  const cities = [...new Set(cars.map((car) => car.lokasi?.kota).filter(Boolean))].sort();
  const filtered = cars.filter((car) => {
    const text = `${car.merek} ${car.model} ${car.platNomor} ${car.lokasi?.kota || ''}`.toLowerCase();
    return text.includes(keyword.trim().toLowerCase()) && (!city || car.lokasi?.kota === city);
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleCars = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const canWrite = punyaRole(...config.writeRoles);
  const canDelete = punyaRole(...config.deleteRoles);

  const openForm = (item = null) => {
    setActionError(null);
    setForm({ item, initial: initialValues(config, item) });
  };

  const save = async (values) => {
    const body = config.fields.reduce((result, field) => {
      const value = valueAt(values, field.name);
      if (value == null || String(value).trim() === '') return result;
      return setValue(result, field.name, field.type === 'number' ? Number(value) : String(value).trim());
    }, {});
    const id = form.item ? getId(form.item) : null;
    await api(id ? `${config.endpoint}/${id}` : config.endpoint, {
      method: id ? 'PUT' : 'POST',
      body,
    });
    setForm(null);
    reload();
  };

  const remove = async (item) => {
    if (!window.confirm(`Hapus ${item.merek} ${item.model} (${item.platNomor})?`)) return;
    setActionError(null);
    try {
      await api(`${config.endpoint}/${getId(item)}`, { method: 'DELETE' });
      if (visibleCars.length === 1 && page > 1) setPage(page - 1);
      reload();
    } catch (reason) {
      setActionError(reason);
    }
  };

  const changeFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  return (
    <>
      <section className="page-intro">
        <div>
          <div className="eyebrow">PENGELOLAAN KENDARAAN</div>
          <h1>Armada <span>rental.</span></h1>
          <p>Kelola kendaraan, lokasi cabang, dan harga sewa dalam satu tempat.</p>
        </div>
        {canWrite && <button className="button button-primary add-button" onClick={() => openForm()}><span>＋</span> Tambah mobil</button>}
      </section>

      <section className="stat-row" aria-label="Ringkasan armada">
        <article className="stat-card"><span className="stat-icon fleet-icon">🚘</span><div><span>Total kendaraan</span><strong>{cars.length}</strong></div><small>terdaftar</small></article>
        <article className="stat-card"><span className="stat-icon filter-icon">⌕</span><div><span>Hasil pencarian</span><strong>{filtered.length}</strong></div><small>sesuai filter</small></article>
        <article className="stat-card role-stat"><span className="stat-icon user-icon">◉</span><div><span>Status akses</span><strong>{user?.role || 'pengunjung'}</strong></div><small>{user?.username || 'mode baca'}</small></article>
      </section>

      <section className="table-card">
        <div className="table-toolbar">
          <div><h2>Daftar armada</h2><p>Data kendaraan yang tersedia di cabang rental.</p></div>
          <div className="filters">
            <label className="search-field"><span>⌕</span><input value={keyword} onChange={changeFilter(setKeyword)} placeholder="Cari mobil atau kota…" aria-label="Cari mobil atau kota" /></label>
            <select value={city} onChange={changeFilter(setCity)} aria-label="Filter kota"><option value="">Semua kota</option>{cities.map((name) => <option key={name} value={name}>{name}</option>)}</select>
            {(keyword || city) && <button className="button button-outline clear-filter" onClick={() => { setKeyword(''); setCity(''); setPage(1); }}>Reset</button>}
          </div>
        </div>

        <ErrorBox error={error || actionError} onClose={actionError ? () => setActionError(null) : undefined} />

        {loading ? <div className="empty-state"><span className="loader" /><span>Memuat data armada…</span></div> : error ? (
          <div className="empty-state"><strong>Data belum dapat dimuat</strong><span>Pastikan backend dan koneksi MongoDB aktif, lalu coba lagi.</span><button className="button button-outline" onClick={reload}>Coba lagi</button></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><span className="empty-icon">⌕</span><strong>{cars.length ? 'Tidak ada hasil yang cocok' : 'Belum ada mobil terdaftar'}</strong><span>{cars.length ? 'Coba ubah kata pencarian atau filter kota.' : 'Tambahkan data armada atau jalankan seed database.'}</span></div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead><tr>{config.columns.map((column) => <th key={column.label}>{column.label}</th>)}{(canWrite || canDelete) && <th className="align-right">Aksi</th>}</tr></thead>
              <tbody>{visibleCars.map((car) => <tr key={getId(car)}>
                {config.columns.map((column, index) => <td key={column.label} className={column.emphasis ? 'cell-emphasis' : undefined}>{index === 0 && <span className="car-thumb" aria-hidden="true">🚘</span>}{column.render(car)}</td>)}
                {(canWrite || canDelete) && <td><div className="actions-cell">{canWrite && <button className="button button-outline small-button" onClick={() => openForm(car)}>Ubah</button>}{canDelete && <button className="button button-danger small-button" onClick={() => remove(car)}>Hapus</button>}</div></td>}
              </tr>)}</tbody>
            </table>
          </div>
        )}

        {!loading && !error && filtered.length > 0 && <Pagination page={page} totalPages={totalPages} total={filtered.length} onChange={setPage} />}
      </section>
      <div className="table-note"><span className="note-dot" /> Data diperbarui langsung dari layanan armada.</div>

      {form && <FormDialog title={form.item ? 'Ubah data mobil' : 'Tambah mobil'} fields={config.fields} initial={form.initial} onSubmit={save} onClose={() => setForm(null)} />}
    </>
  );
}
