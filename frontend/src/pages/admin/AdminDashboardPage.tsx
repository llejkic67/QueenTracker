import { useEffect, useState } from 'react';
import api from '../../api/client';
import { apiError } from '../../lib/apiError';

interface Stats {
  users: number;
  hives: number;
  queens: number;
  quality_checks: number;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/stats').then((r) => setStats(r.data.stats)).catch((e) => setError(apiError(e)));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!stats) return <p className="muted">Učitavanje…</p>;

  return (
    <div>
      <h2>Statistika sistema</h2>
      <div className="stat-row">
        <div className="stat"><div className="stat-value">{stats.users}</div><div className="stat-label">korisnika</div></div>
        <div className="stat"><div className="stat-value">{stats.hives}</div><div className="stat-label">košnica</div></div>
        <div className="stat"><div className="stat-value">{stats.queens}</div><div className="stat-label">matica</div></div>
        <div className="stat"><div className="stat-value">{stats.quality_checks}</div><div className="stat-label">kontrola kvaliteta</div></div>
      </div>
    </div>
  );
}
