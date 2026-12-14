import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth.jsx';

export default function WajibLogin({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="loading-state">Memeriksa sesi…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
