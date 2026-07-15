import { useState, type FormEvent, type ChangeEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', first_name: '', last_name: '', email: '', password: '' });
  const [image, setImage] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setErrors({});
    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      if (image) data.append('profile_image', image);
      await register(data);
      navigate('/dashboard');
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message ?? 'Greška pri registraciji');
        setErrors(err.response?.data?.errors ?? {});
      } else {
        setError('Greška pri registraciji');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="center-screen">
      <form className="card form" onSubmit={handleSubmit} style={{ width: 460 }}>
        <h1>Registracija</h1>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-row">
          <div className="form-group">
            <label>Ime</label>
            <input value={form.first_name} onChange={set('first_name')} />
            {errors.first_name && <div className="form-error">{errors.first_name}</div>}
          </div>
          <div className="form-group">
            <label>Prezime</label>
            <input value={form.last_name} onChange={set('last_name')} />
            {errors.last_name && <div className="form-error">{errors.last_name}</div>}
          </div>
        </div>
        <div className="form-group">
          <label>Korisničko ime</label>
          <input value={form.username} onChange={set('username')} />
          {errors.username && <div className="form-error">{errors.username}</div>}
        </div>
        <div className="form-group">
          <label>Email</label>
          <input type="email" value={form.email} onChange={set('email')} />
          {errors.email && <div className="form-error">{errors.email}</div>}
        </div>
        <div className="form-group">
          <label>Lozinka</label>
          <input type="password" value={form.password} onChange={set('password')} />
          <small className="muted">Min 8 karaktera, jedno veliko slovo i jedan broj.</small>
          {errors.password && <div className="form-error">{errors.password}</div>}
        </div>
        <div className="form-group">
          <label>Profilna slika (opciono)</label>
          <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
        </div>
        <button className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Registracija…' : 'Registruj se'}
        </button>
        <p className="muted" style={{ textAlign: 'center', marginTop: '1rem' }}>
          Imaš nalog? <Link to="/login">Prijavi se</Link>
        </p>
      </form>
    </div>
  );
}
