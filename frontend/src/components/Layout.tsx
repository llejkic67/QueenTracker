import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <>
      <nav className="navbar">
        <Link to={user ? '/dashboard' : '/'} className="nav-brand">🐝 Queen Tracker</Link>
        <div className="nav-links">
          {!user ? (
            <>
              <NavLink to="/">Početna</NavLink>
              <NavLink to="/vodic">Vodič</NavLink>
              <NavLink to="/login">Prijava</NavLink>
              <NavLink to="/register">Registracija</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/dashboard">Dashboard</NavLink>
              <NavLink to="/kosnice">Košnice</NavLink>
              <NavLink to="/matice">Matice</NavLink>
              <NavLink to="/dodele">Dodele</NavLink>
              <NavLink to="/kontrole">Kontrole</NavLink>
              <NavLink to="/rang-lista">Rang lista</NavLink>
              {user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
              <NavLink to="/profil">{user.username}</NavLink>
              <button className="btn btn-secondary btn-sm" onClick={handleLogout}>Odjava</button>
            </>
          )}
        </div>
      </nav>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
