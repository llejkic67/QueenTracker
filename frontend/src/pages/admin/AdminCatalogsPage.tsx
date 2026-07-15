import { useEffect, useState, type FormEvent } from 'react';
import api from '../../api/client';
import type { CatalogItem } from '../../types';
import { apiError } from '../../lib/apiError';

function CatalogManager({ title, endpoint }: { title: string; endpoint: string }) {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  function load() {
    api.get(`/admin/dictionaries/${endpoint}`).then((r) => setItems(r.data.items)).catch((e) => setError(apiError(e)));
  }
  useEffect(load, []);

  async function add(e: FormEvent) {
    e.preventDefault();
    setError('');
    try { await api.post(`/admin/dictionaries/${endpoint}`, { name }); setName(''); load(); } catch (e) { setError(apiError(e)); }
  }
  async function toggle(it: CatalogItem) {
    try { await api.put(`/admin/dictionaries/${endpoint}/${it.id}`, { name: it.name, is_active: !it.is_active }); load(); } catch (e) { setError(apiError(e)); }
  }

  return (
    <div className="card">
      <h3>{title}</h3>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={add} className="flex" style={{ marginBottom: '1rem' }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Novi naziv…" style={{ flex: 1, padding: '0.5rem 0.6rem', borderRadius: 9, border: '1px solid var(--border)' }} />
        <button className="btn btn-primary btn-sm">Dodaj</button>
      </form>
      <table className="table">
        <tbody>
          {items.map((it) => (
            <tr key={it.id}>
              <td>{it.name}</td>
              <td style={{ textAlign: 'right' }}>
                <span className={`badge ${it.is_active ? 'status-active' : 'status-prodata'}`} style={{ marginRight: '0.5rem' }}>{it.is_active ? 'aktivan' : 'neaktivan'}</span>
                <button className="btn btn-secondary btn-sm" onClick={() => toggle(it)}>{it.is_active ? 'Deaktiviraj' : 'Aktiviraj'}</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminCatalogsPage() {
  return (
    <div>
      <h2>Upravljanje katalozima</h2>
      <div className="card-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <CatalogManager title="Tipovi košnica" endpoint="hive-types" />
        <CatalogManager title="Rase matica" endpoint="queen-breeds" />
      </div>
    </div>
  );
}
