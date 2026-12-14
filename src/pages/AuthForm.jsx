import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import { STUDENT_NPM } from '../resources.jsx';

export default function AuthForm({ mode }) {
  const { user, login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isRegister = mode === 'register';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const destination = location.state?.from || '/cars';

  if (user) return <Navigate to={destination} replace />;

  const submit = async (event) => {
    event.preventDefault();
    if (isRegister && password !== confirmPassword) {
      setError(new Error('Konfirmasi password tidak sama.'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await (isRegister ? register : login)(username.trim(), password);
      navigate(destination, { replace: true });
    } catch (reason) {
      setError(reason);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-decoration decoration-one" />
      <div className="auth-decoration decoration-two" />
      <Link to="/cars" className="auth-brand">
        <span className="brand-mark"><span>R</span></span>
        <span>ruang<span className="brand-accent">jalan</span></span>
      </Link>
      <form className="auth-card" onSubmit={submit}>
        <span className="auth-kicker">{isRegister ? 'MULAI BERSAMA KAMI' : 'SELAMAT DATANG KEMBALI'}</span>
        <h1>{isRegister ? 'Buat akun baru' : 'Masuk ke akun'}</h1>
        <p>{isRegister ? 'Daftar untuk mulai mengelola perjalanan.' : 'Masuk untuk mengelola armada rental Anda.'}</p>
        <ErrorBox error={error} />
        <label className="field" htmlFor="username">
          <span>Username</span>
          <input
            id="username"
            autoFocus
            autoComplete="username"
            minLength={3}
            required
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="contoh: staf1"
          />
        </label>
        <label className="field" htmlFor="password">
          <span>Password</span>
          <input
            id="password"
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            minLength={isRegister ? 8 : undefined}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={isRegister ? 'Minimal 8 karakter' : 'Masukkan password'}
          />
        </label>
        {isRegister && (
          <label className="field" htmlFor="confirm-password">
            <span>Konfirmasi password</span>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Ulangi password"
            />
          </label>
        )}
        <button className="button button-primary auth-submit" disabled={busy}>
          {busy ? 'Memproses…' : isRegister ? 'Buat akun' : 'Masuk'}
          {!busy && <span aria-hidden="true">→</span>}
        </button>
        <div className="auth-switch">
          {isRegister ? <>Sudah punya akun? <Link to="/login">Masuk</Link></> : <>Belum punya akun? <Link to="/register">Daftar</Link></>}
        </div>
      </form>
      <p className="auth-footer">RUANG JALAN <span>·</span> NPM {STUDENT_NPM} <span>·</span> RENTAL MANAGEMENT</p>
    </main>
  );
}
