import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(identifier, password);
      navigate('/dashboard');
    } catch (err) {
      setError(axios.isAxiosError(err) ? err.response?.data?.message ?? 'Greška pri prijavi' : 'Greška pri prijavi');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="center-screen">
      <form className="card form" onSubmit={handleSubmit} style={{ width: 400 }}>
        <h1>Prijava</h1>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-group">
          <label>Korisničko ime ili email</label>
          <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoFocus />
        </div>
        <div className="form-group">
          <label>Lozinka</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Prijavljivanje…' : 'Prijavi se'}
        </button>
        <p className="muted" style={{ textAlign: 'center', marginTop: '1rem' }}>
          Nemaš nalog? <Link to="/register">Registruj se</Link>
        </p>
      </form>
    </div>
  );
}
