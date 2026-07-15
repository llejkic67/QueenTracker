import { NavLink, Outlet } from 'react-router-dom';

export default function AdminLayout() {
  return (
    <div>
      <h1>Administracija</h1>
      <div className="nav-links" style={{ marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.6rem' }}>
        <NavLink to="/admin" end>Pregled</NavLink>
        <NavLink to="/admin/korisnici">Korisnici</NavLink>
        <NavLink to="/admin/katalozi">Katalozi</NavLink>
        <NavLink to="/admin/audit">Aktivnosti</NavLink>
      </div>
      <Outlet />
    </div>
  );
}
