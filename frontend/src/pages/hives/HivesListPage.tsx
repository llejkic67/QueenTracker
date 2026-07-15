import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import type { Hive, CatalogItem } from '../../types';
import { apiError } from '../../lib/apiError';
import { MarkingBadge, ScoreBadge } from '../../components/badges';

export default function HivesListPage() {
  const [hives, setHives] = useState<Hive[]>([]);
  const [types, setTypes] = useState<CatalogItem[]>([]);
  const [filters, setFilters] = useState({ apiary_name: '', location: '', hive_type_id: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dictionaries/hive-types').then((r) => setTypes(r.data.hive_types));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api
      .get('/hive', { params })
      .then((r) => setHives(r.data.hives))
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div>
      <div className="page-header">
        <h1>Moje košnice</h1>
        <Link to="/kosnice/nova" className="btn btn-primary">+ Nova košnica</Link>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="form-row" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Pčelinjak</label>
            <input value={filters.apiary_name} onChange={(e) => setFilters({ ...filters, apiary_name: e.target.value })} placeholder="pretraga…" />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Lokacija</label>
            <input value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.target.value })} placeholder="pretraga…" />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Tip košnice</label>
            <select value={filters.hive_type_id} onChange={(e) => setFilters({ ...filters, hive_type_id: e.target.value })}>
              <option value="">Svi tipovi</option>
              {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="muted">Učitavanje…</p>
      ) : hives.length === 0 ? (
        <div className="empty">Nema košnica. <Link to="/kosnice/nova">Dodaj prvu.</Link></div>
      ) : (
        <div className="card-grid">
          {hives.map((h) => (
            <Link to={`/kosnice/${h.id}`} className="card card-link" key={h.id}>
              <div className="flex-between">
                <h3 style={{ margin: 0 }}>{h.code}</h3>
                {h.last_score != null && <ScoreBadge score={h.last_score} />}
              </div>
              <p className="muted" style={{ margin: '0.35rem 0' }}>
                {h.hive_type_name} · {h.location || 'bez lokacije'}
              </p>
              <div className="flex" style={{ marginTop: '0.5rem', flexWrap: 'wrap' }}>
                {h.active_queen_code ? (
                  <>
                    <span className="muted" style={{ fontSize: '0.85rem' }}>Matica:</span>
                    <strong>{h.active_queen_code}</strong>
                    {h.active_queen_color && <MarkingBadge color={h.active_queen_color} />}
                  </>
                ) : (
                  <span className="badge rec-dodati">Bez aktivne matice</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
