import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import type { Queen, CatalogItem, MarkingColor, QueenStatus } from '../../types';
import { apiError } from '../../lib/apiError';
import { markingLabel, statusLabel } from '../../lib/labels';
import { MarkingBadge, ScoreBadge, StatusBadge } from '../../components/badges';

const COLORS: MarkingColor[] = ['bela', 'zuta', 'crvena', 'zelena', 'plava', 'neoznacena'];
const STATUSES: QueenStatus[] = ['aktivna', 'uginula', 'prodata'];

export default function QueensListPage() {
  const [queens, setQueens] = useState<Queen[]>([]);
  const [breeds, setBreeds] = useState<CatalogItem[]>([]);
  const [filters, setFilters] = useState({ status: '', breed_id: '', marking_color: '', birth_year: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dictionaries/queen-breeds').then((r) => setBreeds(r.data.queen_breeds));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api
      .get('/queens', { params })
      .then((r) => setQueens(r.data.queens))
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div>
      <div className="page-header">
        <h1>Moje matice</h1>
        <Link to="/matice/nova" className="btn btn-primary">+ Nova matica</Link>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="form-row" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Status</label>
            <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="">Svi</option>
              {STATUSES.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Rasa</label>
            <select value={filters.breed_id} onChange={(e) => setFilters({ ...filters, breed_id: e.target.value })}>
              <option value="">Sve</option>
              {breeds.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Boja</label>
            <select value={filters.marking_color} onChange={(e) => setFilters({ ...filters, marking_color: e.target.value })}>
              <option value="">Sve</option>
              {COLORS.map((c) => <option key={c} value={c}>{markingLabel[c]}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Godina</label>
            <input type="number" value={filters.birth_year} onChange={(e) => setFilters({ ...filters, birth_year: e.target.value })} placeholder="npr. 2026" />
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="muted">Učitavanje…</p>
      ) : queens.length === 0 ? (
        <div className="empty">Nema matica. <Link to="/matice/nova">Dodaj prvu.</Link></div>
      ) : (
        <div className="card-grid">
          {queens.map((q) => (
            <Link to={`/matice/${q.id}`} className="card card-link" key={q.id}>
              <div className="flex-between">
                <h3 style={{ margin: 0 }}>{q.queen_code}</h3>
                <MarkingBadge color={q.marking_color} />
              </div>
              <p className="muted" style={{ margin: '0.35rem 0' }}>{q.breed_name} · {q.birth_year}</p>
              <div className="flex" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
                <StatusBadge value={q.status} />
                {q.current_hive_code ? (
                  <span className="badge status-active">u {q.current_hive_code}</span>
                ) : (
                  <span className="badge status-prodata">bez košnice</span>
                )}
                {q.avg_score != null && <ScoreBadge score={q.avg_score} />}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
