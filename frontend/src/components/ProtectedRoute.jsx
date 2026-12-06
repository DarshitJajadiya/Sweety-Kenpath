import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Only lets logged-in users through; everyone else goes to the login page.
function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="container muted">Loading…</p>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

export default ProtectedRoute;
