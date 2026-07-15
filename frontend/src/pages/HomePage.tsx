import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div>
      <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
        <h1 style={{ fontSize: '2.2rem' }}>🐝 Queen Tracker</h1>
        <p className="muted" style={{ maxWidth: 560, margin: '0.5rem auto 1.5rem', fontSize: '1.05rem' }}>
          Platforma za evidenciju i praćenje kvaliteta matica. Vodite košnice i matice,
          dodeljujte matice košnicama i kroz redovne kontrole pratite kvalitet svake matice.
        </p>
        <div className="flex" style={{ justifyContent: 'center' }}>
          <Link to="/register" className="btn btn-primary">Registruj se</Link>
          <Link to="/login" className="btn btn-secondary">Prijavi se</Link>
        </div>
      </div>

      <div className="card-grid" style={{ marginTop: '1.5rem' }}>
        <div className="card">
          <h3>🏠 Košnice i matice</h3>
          <p className="muted">Vodite evidenciju svojih košnica i matica na jednom mestu.</p>
        </div>
        <div className="card">
          <h3>📋 Kontrole kvaliteta</h3>
          <p className="muted">Ocenjujte leglo, zaleganje, mirnoću, produktivnost i zdravlje.</p>
        </div>
        <div className="card">
          <h3>⭐ Preporuke</h3>
          <p className="muted">Automatske preporuke: zadržati, pratiti, zameniti ili hitno zameniti.</p>
        </div>
      </div>

      <p className="mt-2" style={{ marginTop: '1.5rem' }}>
        <Link to="/vodic">→ Pogledaj vodič za obeležavanje matica</Link>
      </p>
    </div>
  );
}
