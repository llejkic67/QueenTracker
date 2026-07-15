import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/client';
import type { Assignment, Recommendation } from '../types';
import { apiError, apiErrors } from '../lib/apiError';
import { ScoreBadge, RecommendationBadge } from '../components/badges';

const SCORE_FIELDS = [
  ['brood_score', 'Leglo'],
  ['laying_score', 'Zaleganje'],
  ['calmness_score', 'Mirnoća'],
  ['productivity_score', 'Produktivnost'],
  ['health_score', 'Zdravlje'],
] as const;

// Ista logika kao na backendu — samo za živi prikaz dok korisnik unosi ocene.
function computeRecommendation(queenSeen: boolean, total: number): Recommendation {
  if (!queenSeen) return 'dodati';
  if (total >= 4) return 'zadrzati';
  if (total >= 3) return 'pratiti';
  if (total >= 2) return 'zameniti';
  return 'hitno_zameniti';
}

export default function CheckFormPage() {
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [form, setForm] = useState({
    assignment_id: '',
    check_date: new Date().toISOString().slice(0, 10),
    queen_seen: true,
    eggs_seen: false,
    brood_score: 3,
    laying_score: 3,
    calmness_score: 3,
    productivity_score: 3,
    health_score: 3,
    note: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/queen-hive-assignments', { params: { assignment_status: 'active' } }).then((r) => setAssignments(r.data.assignments));
  }, []);

  const total = (form.brood_score + form.laying_score + form.calmness_score + form.productivity_score + form.health_score) / 5;
  const rec = computeRecommendation(form.queen_seen, total);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setErrors({});
    setSaving(true);
    try {
      await api.post('/queen-quality-checks', { ...form, assignment_id: Number(form.assignment_id) });
      navigate('/kontrole');
    } catch (e) {
      setError(apiError(e));
      setErrors(apiErrors(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <p className="mt-1"><Link to="/kontrole">← Nazad na kontrole</Link></p>
      <h1>Nova kontrola kvaliteta</h1>

      <form className="card form-wide" onSubmit={submit} style={{ marginTop: '1rem' }}>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-row">
          <div className="form-group">
            <label>Dodela (matica u košnici) *</label>
            <select value={form.assignment_id} onChange={(e) => setForm({ ...form, assignment_id: e.target.value })} required>
              <option value="">— izaberi aktivnu dodelu —</option>
              {assignments.map((a) => <option key={a.id} value={a.id}>{a.queen_code} → {a.hive_code}</option>)}
            </select>
            {errors.assignment_id && <div className="form-error">{errors.assignment_id}</div>}
          </div>
          <div className="form-group">
            <label>Datum kontrole *</label>
            <input type="date" value={form.check_date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setForm({ ...form, check_date: e.target.value })} />
            {errors.check_date && <div className="form-error">{errors.check_date}</div>}
          </div>
        </div>

        <div className="flex" style={{ gap: '1.5rem', marginBottom: '1rem' }}>
          <label className="flex" style={{ gap: '0.4rem' }}><input type="checkbox" checked={form.queen_seen} onChange={(e) => setForm({ ...form, queen_seen: e.target.checked })} /> Matica viđena</label>
          <label className="flex" style={{ gap: '0.4rem' }}><input type="checkbox" checked={form.eggs_seen} onChange={(e) => setForm({ ...form, eggs_seen: e.target.checked })} /> Jaja viđena</label>
        </div>

        <div className="form-row" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {SCORE_FIELDS.map(([k, label]) => (
            <div className="form-group" key={k}>
              <label>{label}</label>
              <select value={form[k]} onChange={(e) => setForm({ ...form, [k]: Number(e.target.value) })}>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          ))}
        </div>

        <div className="card" style={{ background: 'var(--amber-soft)', border: 'none', marginBottom: '1rem' }}>
          <div className="flex" style={{ gap: '1.25rem', flexWrap: 'wrap' }}>
            <span className="flex" style={{ gap: '0.4rem' }}>Ukupna ocena: <ScoreBadge score={total} /></span>
            <span className="flex" style={{ gap: '0.4rem' }}>Preporuka: <RecommendationBadge value={rec} /></span>
            <span className="muted" style={{ fontSize: '0.82rem' }}>(konačnu vrednost računa baza pri čuvanju)</span>
          </div>
        </div>

        <div className="form-group">
          <label>Napomena</label>
          <textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} rows={3} />
        </div>

        <div className="flex">
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Čuvanje…' : 'Sačuvaj kontrolu'}</button>
          <Link to="/kontrole" className="btn btn-secondary">Otkaži</Link>
        </div>
      </form>
    </div>
  );
}
