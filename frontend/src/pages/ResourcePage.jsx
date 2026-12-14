import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api, qs } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useApi } from '../useApi.js';
import ErrorBox from '../components/ErrorBox.jsx';
import FormDialog from '../components/FormDialog.jsx';
import Pagination from '../components/Pagination.jsx';

function getId(item) {
  return item?._id ?? item?.id;
}

function getValue(item, path) {
  return path.split('.').reduce((value, key) => value?.[key], item);
}

function setValue(target, path, value) {
  const keys = path.split('.');
  let current = target;
  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      current[key] = value;
      return;
    }
    current[key] = current[key] || {};
    current = current[key];
  });
}

function normalizeResponse(data, page, limit) {
  if (Array.isArray(data)) {
    const start = (page - 1) * limit;
    return { rows: data.slice(start, start + limit), total: data.length, totalPages: Math.ceil(data.length / limit) };
  }
  const rows = Array.isArray(data?.data) ? data.data : [];
  return {
    rows,
    total: Number(data?.total) || 0,
    totalPages: Number(data?.totalPages) || 0,
  };
}

export default function ResourcePage({ config }) {
  const { user, punyaRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [brandInput, setBrandInput] = useState(searchParams.get('merek') || '');
  const [cityInput, setCityInput] = useState(searchParams.get('kota') || '');

  const query = useMemo(() => ({
    page: searchParams.get('page') || '1',
    limit: searchParams.get('limit') || '8',
    sort: searchParams.get('sort') || '-createdAt',
    merek: searchParams.get('merek') || '',
    kota: searchParams.get('kota') || '',
  }), [searchParams]);
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.max(Number.parseInt(query.limit, 10) || 8, 1);
  const requestPath = useMemo(
    () => `${config.endpoint}${qs({ ...query, fields: 'platNomor,merek,model,tahun,hargaSewaPerHari,lokasi.kota,createdAt' })}`,
    [config.endpoint, query]
  );
  const { data, error, loading, reload } = useApi(requestPath);
  const result = normalizeResponse(data, page, limit);
  const canWrite = punyaRole(...config.writeRoles);
  const canDelete = punyaRole(...config.deleteRoles);

  useEffect(() => {
    setBrandInput(query.merek);
    setCityInput(query.kota);
  }, [query.merek, query.kota]);

  const setQuery = (changes) => {
    const next = { ...query, ...changes };
    if ('merek' in changes || 'kota' in changes || 'sort' in changes || 'limit' in changes) next.page = '1';
    setSearchParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value !== '')));
  };

  const initialValues = (item) => config.fields.reduce((values, field) => {
    const value = item ? (field.fromItem ? field.fromItem(item) : getValue(item, field.name)) : '';
    setValue(values, field.name, value == null ? '' : String(value));
    return values;
  }, {});

  const save = async (values) => {
    const item = form?.item;
    const body = {};
    config.fields.forEach((field) => {
      const value = getValue(values, field.name);
      setValue(body, field.name, field.type === 'number' ? Number(value) : value.trim());
    });
    await api(item ? `${config.endpoint}/${getId(item)}` : config.endpoint, {
      method: item ? 'PUT' : 'POST',
      body,
    });
    setForm(null);
    setActionError(null);
    reload();
  };

  const remove = async (item) => {
    if (!window.confirm(`Hapus ${config.single.toLowerCase()} ${item.merek} ${item.model}?`)) return;
    setActionError(null);
    try {
      await api(`${config.endpoint}/${getId(item)}`, { method: 'DELETE' });
      reload();
    } catch (reason) {
      setActionError(reason);
    }
  };

  const rows = result.rows;
  const canSeeWriteActions = canWrite || canDelete;

  return (
    <section className="resource-page">
      <div className="page-intro">
        <div>
          <div className="eyebrow">MANAJEMEN KENDARAAN</div>
          <h1>{config.title}<span>.</span></h1>
          <p>Pantau ketersediaan dan informasi harga seluruh kendaraan rental.</p>
        </div>
        {canWrite && (
          <button className="button button-primary add-button" onClick={() => setForm({})}>
            <span>＋</span> Tambah mobil
          </button>
        )}
      </div>

      <div className="stat-row">
        <article className="stat-card">
          <div className="stat-icon fleet-icon">▱</div>
          <div><span>Total armada</span><strong>{loading ? '—' : result.total}</strong></div>
          <small>unit terdaftar</small>
        </article>
        <article className="stat-card">
          <div className="stat-icon filter-icon">⌕</div>
          <div><span>Filter aktif</span><strong>{String(Number(Boolean(query.merek)) + Number(Boolean(query.kota))).padStart(2, '0')}</strong></div>
          <small>{[query.merek, query.kota].filter(Boolean).join(' · ') || 'semua armada'}</small>
        </article>
        <article className="stat-card role-stat">
          <div className="stat-icon user-icon">◉</div>
          <div><span>Akses akun</span><strong>{user?.role || 'Tamu'}</strong></div>
          <small>{user ? user.username : 'masuk untuk mengelola'}</small>
        </article>
      </div>

      <div className="table-card">
        <div className="table-toolbar">
          <div>
            <h2>Daftar kendaraan</h2>
            <p>Informasi kendaraan yang tersedia di sistem.</p>
          </div>
          <form
            className="filters"
            onSubmit={(event) => {
              event.preventDefault();
              setQuery({ merek: brandInput.trim(), kota: cityInput.trim() });
            }}
          >
            <label className="search-field">
              <span aria-hidden="true">⌕</span>
              <input
                value={brandInput}
                onChange={(event) => setBrandInput(event.target.value)}
                placeholder="Cari merek…"
                aria-label="Filter merek mobil"
              />
            </label>
            <label className="search-field">
              <span aria-hidden="true">⌖</span>
              <input
                value={cityInput}
                onChange={(event) => setCityInput(event.target.value)}
                placeholder="Kota cabang…"
                aria-label="Filter kota cabang"
              />
            </label>
            <select value={query.sort} onChange={(event) => setQuery({ sort: event.target.value })} aria-label="Urutkan">
              <option value="-createdAt">Terbaru</option>
              <option value="merek">Merek A–Z</option>
              <option value="-merek">Merek Z–A</option>
              <option value="tahun">Tahun terlama</option>
              <option value="-tahun">Tahun terbaru</option>
              <option value="hargaSewaPerHari">Harga terendah</option>
              <option value="-hargaSewaPerHari">Harga tertinggi</option>
            </select>
            <button type="submit" className="button button-outline">Cari</button>
            {(query.merek || query.kota || query.sort !== '-createdAt') && (
              <button
                type="button"
                className="button button-quiet clear-filter"
                onClick={() => {
                  setBrandInput('');
                  setCityInput('');
                  setSearchParams({});
                }}
              >
                Reset
              </button>
            )}
          </form>
        </div>

        <ErrorBox error={error || actionError} onClose={() => setActionError(null)} />

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {config.columns.map((column) => <th key={column.label}>{column.label}</th>)}
                {canSeeWriteActions && <th className="align-right">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {!loading && !error && rows.map((row) => (
                <tr key={getId(row)}>
                  {config.columns.map((column, index) => (
                    <td key={column.label}>
                      {index === 0 && <span className="car-thumb" aria-hidden="true">▱</span>}
                      <span className={column.emphasis ? 'cell-emphasis' : ''}>{column.render(row)}</span>
                    </td>
                  ))}
                  {canSeeWriteActions && (
                    <td className="align-right actions-cell">
                      {canWrite && (
                        <button className="button button-quiet small-button" onClick={() => setForm({ item: row })}>
                          Ubah
                        </button>
                      )}
                      {canDelete && (
                        <button className="button button-danger small-button" onClick={() => remove(row)}>
                          Hapus
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <div className="empty-state"><span className="loader" />Memuat data armada…</div>}
          {!loading && !error && rows.length === 0 && (
            <div className="empty-state">
              <span className="empty-icon">⌕</span>
              <strong>{query.merek ? 'Tidak ada mobil yang cocok' : 'Belum ada kendaraan'}</strong>
              <span>{query.merek ? 'Coba kata kunci merek lain.' : 'Tambahkan armada pertama untuk memulai.'}</span>
            </div>
          )}
        </div>
        <Pagination
          page={page}
          totalPages={result.totalPages}
          total={result.total}
          onChange={(nextPage) => setQuery({ page: String(nextPage) })}
        />
      </div>

      <div className="table-note">
        <span className="note-dot" /> Data tersimpan dan dikelola melalui REST API Rental Mobil.
      </div>

      {form && (
        <FormDialog
          key={getId(form.item) || 'new-car'}
          title={form.item ? `Ubah ${config.single}` : `Tambah ${config.single}`}
          fields={config.fields}
          initial={initialValues(form.item)}
          onSubmit={save}
          onClose={() => setForm(null)}
        />
      )}
    </section>
  );
}
