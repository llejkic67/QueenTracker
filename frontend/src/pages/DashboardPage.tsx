import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../lib/apiError';
import { ScoreBadge, RecommendationBadge } from '../components/badges';
import type { Recommendation } from '../types';

interface Summary {
  counts: { hives: number; queens: number; hives_without_queen: number };
  recent_checks: { id: number; check_date: string; total_score: string; recommendation: Recommendation; queen_code: string; hive_code: string }[];
}
interface Warnings {
  old_queens: { id: number; queen_code: string; age: number }[];
  low_quality_queens: { id: number; queen_code: string; avg_score: string }[];
  queens_without_recent_check: { id: number; queen_code: string; last_check: string | null }[];
  hives_without_queen: { id: number; code: string; apiary_name: string }[];
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [warnings, setWarnings] = useState<Warnings | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/dashboard/summary'), api.get('/dashboard/warnings')])
      .then(([s, w]) => {
        setSummary(s.data);
        setWarnings(w.data);
      })
      .catch((e) => setError(apiError(e)));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!summary || !warnings) return <p className="muted">Učitavanje…</p>;

  const hasWarnings =
    warnings.old_queens.length ||
    warnings.low_quality_queens.length ||
    warnings.queens_without_recent_check.length ||
    warnings.hives_without_queen.length;

  return (
    <div>
      <h1>Zdravo, {user?.first_name}! 🐝</h1>

      <div className="stat-row">
        <div className="stat"><div className="stat-value">{summary.counts.hives}</div><div className="stat-label">košnica</div></div>
        <div className="stat"><div className="stat-value">{summary.counts.queens}</div><div className="stat-label">matica</div></div>
        <div className="stat"><div className="stat-value">{summary.counts.hives_without_queen}</div><div className="stat-label">košnica bez matice</div></div>
      </div>

      {hasWarnings ? (
        <div className="card-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
          {warnings.hives_without_queen.length > 0 && (
            <div className="card">
              <h3>🏚️ Košnice bez matice</h3>
              {warnings.hives_without_queen.map((h) => (
                <div key={h.id}><Link to={`/kosnice/${h.id}`}>{h.code}</Link> <span className="muted">— {h.apiary_name}</span></div>
              ))}
            </div>
          )}
          {warnings.old_queens.length > 0 && (
            <div className="card">
              <h3>⏳ Matice starije od 2 godine</h3>
              {warnings.old_queens.map((q) => (
                <div key={q.id}><Link to={`/matice/${q.id}`}>{q.queen_code}</Link> <span className="muted">({q.age} god.)</span></div>
              ))}
            </div>
          )}
          {warnings.low_quality_queens.length > 0 && (
            <div className="card">
              <h3>⚠️ Niska prosečna ocena (&lt; 3)</h3>
              {warnings.low_quality_queens.map((q) => (
                <div key={q.id} className="flex" style={{ gap: '0.5rem' }}><Link to={`/matice/${q.id}`}>{q.queen_code}</Link> <ScoreBadge score={q.avg_score} /></div>
              ))}
            </div>
          )}
          {warnings.queens_without_recent_check.length > 0 && (
            <div className="card">
              <h3>🔍 Bez skorašnje kontrole</h3>
              {warnings.queens_without_recent_check.map((q) => (
                <div key={q.id}><Link to={`/matice/${q.id}`}>{q.queen_code}</Link> <span className="muted">({q.last_check ? `posl. ${q.last_check}` : 'nikad'})</span></div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="card"><p className="muted" style={{ margin: 0 }}>Nema upozorenja — sve je pod kontrolom. 👍</p></div>
      )}

      <div className="flex-between" style={{ marginTop: '1.5rem', marginBottom: '0.75rem' }}>
        <h2 style={{ margin: 0 }}>Poslednje kontrole</h2>
        <Link to="/rang-lista">Rang lista →</Link>
      </div>
      {summary.recent_checks.length === 0 ? (
        <p className="muted">Još nema kontrola.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Datum</th><th>Matica</th><th>Košnica</th><th>Ocena</th><th>Preporuka</th></tr>
            </thead>
            <tbody>
              {summary.recent_checks.map((c) => (
                <tr key={c.id}>
                  <td>{c.check_date}</td>
                  <td>{c.queen_code}</td>
                  <td>{c.hive_code}</td>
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
