export default function ErrorBox({ error, onClose }) {
  if (!error) return null;
  return (
    <div className="error-box" role="alert">
      <div>
        <strong>{error.message || 'Terjadi kesalahan.'}</strong>
        {Array.isArray(error.detail) && (
          <ul>{error.detail.map((item) => <li key={item}>{item}</li>)}</ul>
        )}
      </div>
      {onClose && <button className="icon-button" onClick={onClose} aria-label="Tutup pesan">×</button>}
    </div>
  );
}
