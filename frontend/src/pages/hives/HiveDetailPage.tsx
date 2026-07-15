import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../api/client';
import type { Hive, MarkingColor, Recommendation } from '../../types';
import { apiError } from '../../lib/apiError';
import { MarkingBadge, ScoreBadge, RecommendationBadge } from '../../components/badges';

interface ActiveQueen {
  id: number;
  queen_code: string;
  marking_color: MarkingColor;
  status: string;
  assignment_id: number;
  assigned_at: string;
}
interface Check {
  id: number;
  check_date: string;
  queen_seen: number;
  total_score: string;
  recommendation: Recommendation;
  queen_code: string;
}

export default function HiveDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [hive, setHive] = useState<Hive | null>(null);
  const [activeQueen, setActiveQueen] = useState<ActiveQueen | null>(null);
  const [checks, setChecks] = useState<Check[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/hive/${id}`)
      .then((r) => {
        setHive(r.data.hive);
        setActiveQueen(r.data.active_queen);
        setChecks(r.data.quality_checks);
      })
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, [id]);

  async function archive() {
    if (!window.confirm('Arhivirati ovu košnicu? Neće se fizički obrisati, samo skloniti iz liste.')) return;
    try {
      await api.delete(`/hive/${id}`);
      navigate('/kosnice');
    } catch (e) {
      setError(apiError(e));
    }
  }

  if (loading) return <p className="muted">Učitavanje…</p>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!hive) return null;

  return (
    <div>
      <p className="mt-1"><Link to="/kosnice">← Nazad na košnice</Link></p>
      <div className="page-header">
        <h1>Košnica {hive.code}</h1>
        <div className="flex">
          <Link to={`/kosnice/${hive.id}/izmena`} className="btn btn-secondary btn-sm">Izmeni</Link>
          <button className="btn btn-danger btn-sm" onClick={archive}>Arhiviraj</button>
        </div>
      </div>

      <div className="card-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <h3>Podaci</h3>
          <p><span className="muted">Tip: </span>{hive.hive_type_name}</p>
          <p><span className="muted">Pčelinjak: </span>{hive.apiary_name}</p>
          <p><span className="muted">Lokacija: </span>{hive.location || '—'}</p>
          {hive.note && <p><span className="muted">Napomena: </span>{hive.note}</p>}
        </div>
        <div className="card">
          <h3>Aktivna matica</h3>
          {activeQueen ? (
            <div className="flex" style={{ flexWrap: 'wrap' }}>
              <Link to={`/matice/${activeQueen.id}`}><strong>{activeQueen.queen_code}</strong></Link>
              <MarkingBadge color={activeQueen.marking_color} />
              <span className="muted" style={{ fontSize: '0.85rem' }}>od {activeQueen.assigned_at}</span>
            </div>
          ) : (
            <p className="muted">Nema aktivne matice u ovoj košnici.</p>
          )}
        </div>
      </div>

      <h2 style={{ marginTop: '1.5rem' }}>Kontrole kvaliteta</h2>
      {checks.length === 0 ? (
        <p className="muted">Još nema kontrola za ovu košnicu.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Datum</th><th>Matica</th><th>Viđena</th><th>Ocena</th><th>Preporuka</th></tr>
            </thead>
            <tbody>
              {checks.map((c) => (
                <tr key={c.id}>
                  <td>{c.check_date}</td>
                  <td>{c.queen_code}</td>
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
