import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth.jsx';
import { STUDENT_NPM } from '../resources.jsx';

function Icon({ name }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'grid') return <svg {...common}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>;
  if (name === 'rentals') return <svg {...common}><rect x="4" y="4" width="16" height="17" rx="2" /><path d="M8 2v4M16 2v4M8 11h8M8 15h5" /></svg>;
  return <svg {...common}><path d="M3 13h2l2-5h10l3 5h1a1 1 0 0 1 1 1v4h-2" /><path d="M3 18v-4a1 1 0 0 1 1-1" /><path d="M7 18h10" /><circle cx="6" cy="18" r="2" /><circle cx="18" cy="18" r="2" /><path d="M7 8l1-3h8l2 3" /></svg>;
}

export default function Layout() {
  const { user, loading, logout, punyaRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const currentPage = location.pathname.startsWith('/rentals') ? 'Data penyewaan' : 'Armada mobil';

  const leave = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-mark"><Icon name="car" /></span>
          <span>ruang<span className="brand-accent">jalan</span><small>RENTAL MANAGEMENT</small></span>
        </Link>
        <div className="sidebar-label">MENU UTAMA</div>
        <nav className="side-nav">
          <NavLink to="/cars" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Icon name="grid" /> <span>Armada mobil</span>
          </NavLink>
          {punyaRole('admin', 'staf') && <NavLink to="/rentals" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Icon name="rentals" /> <span>Data penyewaan</span>
          </NavLink>}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon">✦</span>
            <strong>Butuh bantuan?</strong>
            <p>Kelola armada, data customer, dan permintaan sewa dalam satu tempat.</p>
          </div>
          <div className="sidebar-footer">RUANG JALAN <span>·</span> NPM {STUDENT_NPM}</div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{currentPage}</strong></div>
          <div className="account-area">
            <span className="status-dot" />
            {loading ? <span className="muted">Memeriksa sesi…</span> : user ? (
              <>
                <div className="avatar">{user.username.slice(0, 1).toUpperCase()}</div>
                <div className="account-copy">
                  <strong title={user.berlakuSampai ? `Sesi berlaku sampai ${new Date(user.berlakuSampai).toLocaleString('id-ID')}` : undefined}>{user.username}</strong>
                  <span>{user.role}</span>
                </div>
                <button className="button button-quiet logout-button" onClick={leave}>Keluar</button>
              </>
            ) : <Link className="button button-quiet" to="/login">Masuk</Link>}
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
        <footer className="page-footer"><span>Ruang Jalan <b>·</b> NPM {STUDENT_NPM}</span><span>Kelola armada dengan lebih tenang.</span></footer>
      </div>
    </div>
  );
}
