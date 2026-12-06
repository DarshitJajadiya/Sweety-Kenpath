import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Login and sign up pages: a logged-in user is sent to the app instead.
function GuestRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="container muted">Loading…</p>;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

export default GuestRoute;
