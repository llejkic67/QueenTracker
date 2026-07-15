import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import type { QualityCheck, Recommendation } from '../types';
import { apiError } from '../lib/apiError';
import { recommendationLabel } from '../lib/labels';
import { ScoreBadge, RecommendationBadge } from '../components/badges';

const RECS: Recommendation[] = ['zadrzati', 'pratiti', 'zameniti', 'hitno_zameniti', 'dodati'];

export default function ChecksListPage() {
  const [checks, setChecks] = useState<QualityCheck[]>([]);
  const [filters, setFilters] = useState({ recommendation: '', date_from: '', date_to: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api
      .get('/queen-quality-checks', { params })
      .then((r) => setChecks(r.data.checks))
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div>
      <div className="page-header">
        <h1>Kontrole kvaliteta</h1>
        <Link to="/kontrole/nova" className="btn btn-primary">+ Nova kontrola</Link>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="form-row" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Preporuka</label>
            <select value={filters.recommendation} onChange={(e) => setFilters({ ...filters, recommendation: e.target.value })}>
              <option value="">Sve</option>
              {RECS.map((r) => <option key={r} value={r}>{recommendationLabel[r]}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Od datuma</label>
            <input type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Do datuma</label>
            <input type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} />
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="muted">Učitavanje…</p>
      ) : checks.length === 0 ? (
        <div className="empty">Nema kontrola. <Link to="/kontrole/nova">Dodaj prvu.</Link></div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Datum</th><th>Matica</th><th>Košnica</th><th>Viđena</th><th>Ocena</th><th>Preporuka</th></tr>
            </thead>
            <tbody>
              {checks.map((c) => (
                <tr key={c.id}>
                  <td>{c.check_date}</td>
                  <td>{c.queen_code}</td>
                  <td>{c.hive_code}</td>
                  <td>{c.queen_seen ? 'Da' : 'Ne'}</td>
                  <td><ScoreBadge score={c.total_score} /></td>
                  <td><RecommendationBadge value={c.recommendation} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
