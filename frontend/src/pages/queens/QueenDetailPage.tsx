import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../api/client';
import type { Queen, Recommendation } from '../../types';
import { apiError } from '../../lib/apiError';
import { originLabel } from '../../lib/labels';
import { MarkingBadge, ScoreBadge, StatusBadge, RecommendationBadge } from '../../components/badges';

interface CurrentHive { id: number; code: string; apiary_name: string; assigned_at: string; }
interface Stats {
  age: number;
  avg_score: number | null;
  last_score: number | null;
  last_recommendation: Recommendation | null;
  last_check_date: string | null;
  checks_count: number;
}
interface Check {
  id: number;
  check_date: string;
  queen_seen: number;
  eggs_seen: number;
  total_score: string;
  recommendation: Recommendation;
  hive_code: string;
}

// Broj dana od datuma (YYYY-MM-DD) do danas.
function daysSince(dateStr: string): number {
  const d = new Date(dateStr + 'T00:00:00');
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000));
}
function daniText(n: number): string {
  if (n === 0) return 'danas';
  if (n === 1) return 'juče';
  return `pre ${n} dana`;
}

export default function QueenDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [queen, setQueen] = useState<Queen | null>(null);
  const [currentHive, setCurrentHive] = useState<CurrentHive | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [checks, setChecks] = useState<Check[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/queens/${id}`)
      .then((r) => {
        setQueen(r.data.queen);
        setCurrentHive(r.data.current_hive);
        setStats(r.data.stats);
        setChecks(r.data.quality_checks);
      })
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, [id]);

  async function archive() {
    if (!window.confirm('Arhivirati ovu maticu?')) return;
    try {
      await api.delete(`/queens/${id}`);
      navigate('/matice');
    } catch (e) {
      setError(apiError(e));
    }
  }

  if (loading) return <p className="muted">Učitavanje…</p>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!queen || !stats) return null;

  // Profil kvaliteta — računa se iz istorije kontrola (sortirane od najnovije ka starijoj).
  const lastSeen = checks.find((c) => c.queen_seen);
  const trend: 'up' | 'down' | 'flat' | null =
    checks.length >= 2
      ? Number(checks[0].total_score) > Number(checks[1].total_score)
        ? 'up'
        : Number(checks[0].total_score) < Number(checks[1].total_score)
          ? 'down'
          : 'flat'
      : null;
  const trendMeta: Record<'up' | 'down' | 'flat', { cls: string; label: string }> = {
    up: { cls: 'rec-zadrzati', label: '↑ Raste' },
    down: { cls: 'rec-hitno_zameniti', label: '↓ Pada' },
    flat: { cls: 'status-prodata', label: '→ Stabilno' },
  };

  return (
    <div>
      <p className="mt-1"><Link to="/matice">← Nazad na matice</Link></p>
      <div className="page-header">
        <h1 className="flex" style={{ gap: '0.6rem' }}>Matica {queen.queen_code} <MarkingBadge color={queen.marking_color} /></h1>
        <div className="flex">
          <Link to={`/matice/${queen.id}/izmena`} className="btn btn-secondary btn-sm">Izmeni</Link>
          <button className="btn btn-danger btn-sm" onClick={archive}>Arhiviraj</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem', display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <span><span className="muted">Poslednji put viđena: </span><strong>{lastSeen ? daniText(daysSince(lastSeen.check_date)) : 'nije viđena u kontrolama'}</strong></span>
        <span className="flex" style={{ gap: '0.45rem' }}>
          <span className="muted">Trend kvaliteta:</span>
          {trend ? <span className={`badge ${trendMeta[trend].cls}`}>{trendMeta[trend].label}</span> : <span className="muted">— (potrebne 2 kontrole)</span>}
        </span>
      </div>

      <div className="stat-row">
        <div className="stat"><div className="stat-value">{stats.age}</div><div className="stat-label">godina starosti</div></div>
        <div className="stat"><div className="stat-value">{stats.avg_score ?? '—'}</div><div className="stat-label">prosečna ocena</div></div>
        <div className="stat"><div className="stat-value">{stats.checks_count}</div><div className="stat-label">kontrola</div></div>
        <div className="stat">
          <div className="stat-label" style={{ marginBottom: '0.45rem' }}>preporuka</div>
          {stats.last_recommendation ? <RecommendationBadge value={stats.last_recommendation} /> : <span className="muted">—</span>}
        </div>
      </div>

      <div className="card-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <h3>Podaci</h3>
          <p><span className="muted">Rasa: </span>{queen.breed_name}</p>
          <p><span className="muted">Godina: </span>{queen.birth_year}</p>
          <p><span className="muted">Poreklo: </span>{originLabel[queen.origin]}</p>
          <p className="flex"><span className="muted">Status: </span><StatusBadge value={queen.status} /></p>
          {queen.note && <p><span className="muted">Napomena: </span>{queen.note}</p>}
        </div>
        <div className="card">
          <h3>Trenutna košnica</h3>
          {currentHive ? (
            <p>
              <Link to={`/kosnice/${currentHive.id}`}><strong>{currentHive.code}</strong></Link> — {currentHive.apiary_name}{' '}
              <span className="muted">(od {currentHive.assigned_at})</span>
            </p>
          ) : (
            <p className="muted">Matica trenutno nije ni u jednoj košnici.</p>
          )}
        </div>
      </div>

      <h2 style={{ marginTop: '1.5rem' }}>Istorija kontrola kvaliteta</h2>
      {checks.length === 0 ? (
        <p className="muted">Još nema kontrola za ovu maticu.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Datum</th><th>Košnica</th><th>Viđena</th><th>Jaja</th><th>Ocena</th><th>Preporuka</th></tr>
            </thead>
            <tbody>
              {checks.map((c) => (
                <tr key={c.id}>
                  <td>{c.check_date}</td>
                  <td>{c.hive_code}</td>
                  <td>{c.queen_seen ? 'Da' : 'Ne'}</td>
                  <td>{c.eggs_seen ? 'Da' : 'Ne'}</td>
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
