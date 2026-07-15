import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Štiti rute: bez prijave -> /login.
// requireAdmin=true -> obični pčelar se preusmerava na /dashboard (blokada i na frontu).
export default function ProtectedRoute({ requireAdmin = false }: { requireAdmin?: boolean }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="center-screen muted">Učitavanje…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (requireAdmin && user.role !== 'admin') return <Navigate to="/dashboard" replace />;

  return <Outlet />;
}
