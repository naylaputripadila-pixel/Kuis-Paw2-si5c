export default function Pagination({ page, totalPages, total, onChange }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, index) => {
    if (totalPages <= 7) return index + 1;
    if (page <= 4) return index + 1;
    if (page >= totalPages - 3) return totalPages - 6 + index;
    return page - 3 + index;
  });

  return (
    <nav className="pagination" aria-label="Navigasi halaman">
      <span className="muted">{total.toLocaleString('id-ID')} mobil ditemukan</span>
      <div className="pagination-actions">
        <button className="button button-quiet" onClick={() => onChange(page - 1)} disabled={page <= 1}>
          Sebelumnya
        </button>
        {pages.map((number) => (
          <button
            key={number}
            className={`page-number${number === page ? ' active' : ''}`}
            onClick={() => onChange(number)}
            aria-current={number === page ? 'page' : undefined}
          >
            {number}
          </button>
        ))}
        <button className="button button-quiet" onClick={() => onChange(page + 1)} disabled={page >= totalPages}>
          Berikutnya
        </button>
      </div>
    </nav>
  );
}
