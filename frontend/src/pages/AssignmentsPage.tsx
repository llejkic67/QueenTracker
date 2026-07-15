import { useEffect, useState, type FormEvent } from 'react';
import api from '../api/client';
import type { Assignment, Queen, Hive } from '../types';
import { apiError } from '../lib/apiError';
import { StatusBadge } from '../components/badges';

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [queens, setQueens] = useState<Queen[]>([]);
  const [hives, setHives] = useState<Hive[]>([]);
  const [form, setForm] = useState({ queen_id: '', hive_id: '', assigned_at: todayStr() });
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get('/queen-hive-assignments', { params: statusFilter ? { assignment_status: statusFilter } : {} }),
      api.get('/queens'),
      api.get('/hive'),
    ])
      .then(([a, q, h]) => {
        setAssignments(a.data.assignments);
        setQueens(q.data.queens);
        setHives(h.data.hives);
      })
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, [statusFilter, msg]);

  // Slobodne matice = aktivne i bez trenutne košnice; prazne košnice = bez aktivne matice.
  const availableQueens = queens.filter((q) => !q.current_hive_id && q.status === 'aktivna');
  const availableHives = hives.filter((h) => !h.active_queen_id);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await api.post('/queen-hive-assignments', { queen_id: Number(form.queen_id), hive_id: Number(form.hive_id), assigned_at: form.assigned_at });
      setForm({ queen_id: '', hive_id: '', assigned_at: todayStr() });
      setMsg('Dodela je kreirana.');
    } catch (e) {
      setError(apiError(e));
    }
  }

  async function end(id: number) {
    if (!window.confirm('Zatvoriti ovu aktivnu dodelu (današnjim datumom)?')) return;
    try {
      await api.put(`/queen-hive-assignments/${id}/end`, { ended_at: todayStr() });
      setMsg('Dodela je zatvorena.');
    } catch (e) {
      setError(apiError(e));
    }
  }

  return (
    <div>
      <h1>Dodele matica košnicama</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h3>Nova dodela</h3>
        <form onSubmit={submit}>
          <div className="form-row" style={{ gridTemplateColumns: '1fr 1fr 1fr auto', alignItems: 'end' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Matica (slobodna)</label>
              <select value={form.queen_id} onChange={(e) => setForm({ ...form, queen_id: e.target.value })} required>
                <option value="">— izaberi —</option>
                {availableQueens.map((q) => <option key={q.id} value={q.id}>{q.queen_code}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Košnica (prazna)</label>
              <select value={form.hive_id} onChange={(e) => setForm({ ...form, hive_id: e.target.value })} required>
                <option value="">— izaberi —</option>
                {availableHives.map((h) => <option key={h.id} value={h.id}>{h.code}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Datum dodele</label>
              <input type="date" value={form.assigned_at} max={todayStr()} onChange={(e) => setForm({ ...form, assigned_at: e.target.value })} />
            </div>
            <button className="btn btn-primary" disabled={!availableQueens.length || !availableHives.length}>Dodeli</button>
          </div>
        </form>
        {(!availableQueens.length || !availableHives.length) && (
          <p className="muted" style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
            Za novu dodelu treba bar jedna slobodna matica i jedna prazna košnica.
          </p>
        )}
      </div>

      <div className="flex-between" style={{ marginBottom: '0.75rem' }}>
        <h2 style={{ margin: 0 }}>Istorija dodela</h2>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 'auto', padding: '0.4rem 0.6rem', borderRadius: 9, border: '1px solid var(--border)' }}>
          <option value="">Sve</option>
          <option value="active">Aktivne</option>
          <option value="ended">Završene</option>
        </select>
      </div>

      {loading ? (
        <p className="muted">Učitavanje…</p>
      ) : assignments.length === 0 ? (
        <div className="empty">Nema dodela.</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Matica</th><th>Košnica</th><th>Od</th><th>Do</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {assignments.map((a) => (
                <tr key={a.id}>
                  <td>{a.queen_code}</td>
                  <td>{a.hive_code}</td>
                  <td>{a.assigned_at}</td>
                  <td>{a.ended_at || '—'}</td>
                  <td><StatusBadge value={a.assignment_status} /></td>
                  <td>{a.assignment_status === 'active' && <button className="btn btn-secondary btn-sm" onClick={() => end(a.id)}>Zatvori</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
