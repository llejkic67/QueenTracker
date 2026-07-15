import { useEffect, useState } from 'react';
import api from '../../api/client';
import type { User } from '../../types';
import { apiError } from '../../lib/apiError';
import { useAuth } from '../../context/AuthContext';

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    api.get('/admin/users').then((r) => setUsers(r.data.users)).catch((e) => setError(apiError(e))).finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function changeRole(id: number, role: string) {
    try { await api.put(`/admin/users/${id}/role`, { role }); load(); } catch (e) { setError(apiError(e)); }
  }
  async function toggleStatus(id: number, is_active: boolean) {
    try { await api.put(`/admin/users/${id}/status`, { is_active }); load(); } catch (e) { setError(apiError(e)); }
  }

  if (loading) return <p className="muted">Učitavanje…</p>;

  return (
    <div>
      <h2>Upravljanje korisnicima</h2>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>ID</th><th>Korisnik</th><th>Email</th><th>Uloga</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.first_name} {u.last_name} <span className="muted">@{u.username}</span></td>
                <td>{u.email}</td>
                <td>
                  {u.id === me?.id ? (
                    <span className="badge status-active">{u.role}</span>
                  ) : (
                    <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)} style={{ padding: '0.3rem 0.4rem', width: 'auto', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <option value="pcelar">pcelar</option>
                      <option value="admin">admin</option>
                    </select>
                  )}
                </td>
                <td><span className={`badge ${u.is_active ? 'status-active' : 'status-uginula'}`}>{u.is_active ? 'Aktivan' : 'Deaktiviran'}</span></td>
                <td>{u.id !== me?.id && (
                  <button className="btn btn-secondary btn-sm" onClick={() => toggleStatus(u.id, !u.is_active)}>
                    {u.is_active ? 'Deaktiviraj' : 'Aktiviraj'}
                  </button>
                )}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
