import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { apiError } from '../lib/apiError';
import { ScoreBadge } from '../components/badges';

interface RankRow {
  id: number;
  queen_code: string;
  breed_name: string;
  avg_score: string;
  checks_count: number;
}

export default function RankingPage() {
  const [ranking, setRanking] = useState<RankRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/quality-ranking')
      .then((r) => setRanking(r.data.ranking))
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1>Rang lista matica</h1>
      <p className="muted">Najbolje matice po prosečnoj oceni kvaliteta.</p>
      {error && <div className="alert alert-error">{error}</div>}
      {loading ? (
        <p className="muted">Učitavanje…</p>
      ) : ranking.length === 0 ? (
        <div className="empty">Još nema ocenjenih matica.</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>#</th><th>Matica</th><th>Rasa</th><th>Prosek</th><th>Kontrola</th></tr>
            </thead>
            <tbody>
              {ranking.map((q, i) => (
                <tr key={q.id}>
                  <td><strong>{i + 1}</strong></td>
                  <td><Link to={`/matice/${q.id}`}>{q.queen_code}</Link></td>
                  <td>{q.breed_name}</td>
                  <td><ScoreBadge score={q.avg_score} /></td>
                  <td>{q.checks_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
