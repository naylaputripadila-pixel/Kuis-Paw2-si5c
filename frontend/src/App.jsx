
import { Navigate, Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import WajibLogin from './components/WajibLogin.jsx';
import AuthForm from './pages/AuthForm.jsx';
import ResourcePage from './pages/ResourcePage.jsx';
import CustomerPage from './pages/CustomerPage.jsx';
import RentalManagementPage from './pages/RentalManagementPage.jsx';
import { rentalMobil } from './resources.jsx';

function NotFound() {
  return (
    <div className="not-found">
      <span>404</span>
      <h1>Halaman tidak ditemukan</h1>
      <p>Alamat yang Anda buka tidak tersedia.</p>
      <a className="button button-primary" href="/cars">
        Kembali ke armada
      </a>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Halaman Login */}
      <Route
        path="/login"
        element={<AuthForm mode="login" />}
      />

      {/* Halaman Register */}
      <Route
        path="/register"
        element={<AuthForm mode="register" />}
      />

      {/* Halaman Customer / Pengguna */}
      <Route
        path="/customer"
        element={<CustomerPage />}
      />

      {/* Layout utama */}
      <Route element={<Layout />}>
        <Route
          index
          element={<Navigate to="/cars" replace />}
        />

        {/* Halaman Armada */}
        <Route
          path={rentalMobil.path}
          element={<ResourcePage config={rentalMobil} />}
        />

        <Route
          path="/rentals"
          element={
            <WajibLogin>
              <RentalManagementPage />
            </WajibLogin>
          }
        />

        {/* Halaman Akun */}
        <Route
          path="/account"
          element={
            <WajibLogin>
              <div className="account-page">
                <div className="eyebrow">AKUN AKTIF</div>
                <h1>Halo, akun Anda terhubung.</h1>
                <p>
                  Sesi login dilindungi dengan JSON Web Token.
                </p>
              </div>
            </WajibLogin>
          }
        />

        {/* Halaman tidak ditemukan */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
