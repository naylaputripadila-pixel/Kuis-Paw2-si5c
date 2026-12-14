function errorHttp(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function notFoundHandler(req, res) {
  res.status(404).json({ message: `Rute ${req.method} ${req.originalUrl} tidak ditemukan` });
}

function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Format JSON tidak valid' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Nilai '${err.value}' tidak valid untuk field ${err.path}` });
  }
  if (err.name === 'ValidationError') {
    const detail = Object.values(err.errors).map((e) =>
      e.name === 'CastError' ? `Nilai untuk ${e.path} tidak valid` : e.message
    );
    return res.status(400).json({ message: 'Data tidak valid', detail });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    return res.status(409).json({ message: field ? `Nilai ${field} sudah dipakai` : 'Data duplikat' });
  }

  const status = err.status || 500;

  if (status === 500) {
    console.error('Unhandled server error:', err);
    return res.status(500).json({ message: 'Terjadi kesalahan pada server' });
  }

  res.status(status).json({ message: err.message });
}

module.exports = { errorHttp, notFoundHandler, errorHandler };