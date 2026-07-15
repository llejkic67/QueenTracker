import { useEffect, useState } from 'react';
import api from '../../api/client';
import { apiError } from '../../lib/apiError';

interface Entry {
  id: number;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  username: string | null;
  created_at: string;
}

export default function AdminAuditPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/audit-log').then((r) => setEntries(r.data.entries)).catch((e) => setError(apiError(e))).finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="muted">Učitavanje…</p>;

  return (
    <div>
      <h2>Evidencija aktivnosti</h2>
      {error && <div className="alert alert-error">{error}</div>}
      {entries.length === 0 ? (
        <p className="muted">Nema zabeleženih aktivnosti.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Vreme</th><th>Korisnik</th><th>Akcija</th><th>Entitet</th></tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td>{e.created_at?.replace('T', ' ').slice(0, 19)}</td>
                  <td>{e.username || '—'}</td>
                  <td>{e.action}</td>
                  <td>{e.entity_type ? `${e.entity_type} #${e.entity_id ?? ''}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
