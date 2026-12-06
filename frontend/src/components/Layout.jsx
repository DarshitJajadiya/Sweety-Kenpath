import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <span className="brand">Sweety</span>
          <nav className="nav-links">
            <NavLink to="/" end>
              Readings
            </NavLink>
            <NavLink to="/reports">Reports</NavLink>
          </nav>
          <div className="nav-user">
            <span className="muted">Hi, {user.name}</span>
            <button type="button" className="btn btn-secondary" onClick={logout}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}

export default Layout;
