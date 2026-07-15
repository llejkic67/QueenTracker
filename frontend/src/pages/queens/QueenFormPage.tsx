import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../../api/client';
import type { CatalogItem, MarkingColor, Origin, QueenStatus } from '../../types';
import { apiError, apiErrors } from '../../lib/apiError';
import { markingColorForYear, markingLabel, originLabel, statusLabel } from '../../lib/labels';
import { MarkingBadge } from '../../components/badges';

const ORIGINS: Origin[] = ['kupljena', 'rojena', 'selekcionisana', 'nepoznato'];
const STATUSES: QueenStatus[] = ['aktivna', 'uginula', 'prodata'];
const COLORS: MarkingColor[] = ['bela', 'zuta', 'crvena', 'zelena', 'plava', 'neoznacena'];

export default function QueenFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [breeds, setBreeds] = useState<CatalogItem[]>([]);
  const [form, setForm] = useState({
    queen_code: '', breed_id: '', birth_year: String(new Date().getFullYear()),
    marking_color: '', origin: 'kupljena', status: 'aktivna', note: '',
  });
  const [autoColor, setAutoColor] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/dictionaries/queen-breeds').then((r) => setBreeds(r.data.queen_breeds));
    if (editing) {
      api
        .get(`/queens/${id}`)
        .then((r) => {
          const q = r.data.queen;
          setForm({ queen_code: q.queen_code, breed_id: String(q.breed_id), birth_year: String(q.birth_year), marking_color: q.marking_color, origin: q.origin, status: q.status, note: q.note ?? '' });
          setAutoColor(false);
        })
        .catch((e) => setError(apiError(e)));
    }
  }, [id, editing]);

  // Aplikacija predlaže boju na osnovu godine izleganja.
  const suggested = markingColorForYear(Number(form.birth_year));
  const effectiveColor: MarkingColor = autoColor ? suggested : ((form.marking_color || 'neoznacena') as MarkingColor);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setErrors({});
    setSaving(true);
    try {
      const payload = { ...form, breed_id: Number(form.breed_id), birth_year: Number(form.birth_year), marking_color: effectiveColor };
      if (editing) await api.put(`/queens/${id}`, payload);
      else await api.post('/queens', payload);
      navigate('/matice');
    } catch (e) {
      setError(apiError(e));
      setErrors(apiErrors(e));
    } finally {
      setSaving(false);
    }
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <div>
      <p className="mt-1"><Link to="/matice">← Nazad na matice</Link></p>
      <h1>{editing ? 'Izmena matice' : 'Nova matica'}</h1>

      <form className="card form-wide" onSubmit={submit} style={{ marginTop: '1rem' }}>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-row">
          <div className="form-group">
            <label>Oznaka matice *</label>
            <input value={form.queen_code} onChange={set('queen_code')} placeholder="npr. Q2026001" />
            {errors.queen_code && <div className="form-error">{errors.queen_code}</div>}
          </div>
          <div className="form-group">
            <label>Rasa *</label>
            <select value={form.breed_id} onChange={set('breed_id')}>
              <option value="">— izaberi —</option>
              {breeds.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            {errors.breed_id && <div className="form-error">{errors.breed_id}</div>}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Godina izleganja *</label>
            <input type="number" value={form.birth_year} onChange={set('birth_year')} />
            {errors.birth_year && <div className="form-error">{errors.birth_year}</div>}
          </div>
          <div className="form-group">
            <label>Boja oznake</label>
            <div className="flex" style={{ marginBottom: '0.45rem' }}>
              <label style={{ fontWeight: 400, fontSize: '0.85rem' }}>
                <input type="checkbox" checked={autoColor} onChange={(e) => setAutoColor(e.target.checked)} /> Predloži po godini
              </label>
              <MarkingBadge color={effectiveColor} />
            </div>
            {!autoColor && (
              <select value={form.marking_color} onChange={set('marking_color')}>
                {COLORS.map((c) => <option key={c} value={c}>{markingLabel[c]}</option>)}
              </select>
            )}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Poreklo</label>
            <select value={form.origin} onChange={set('origin')}>
              {ORIGINS.map((o) => <option key={o} value={o}>{originLabel[o]}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Status</label>
            <select value={form.status} onChange={set('status')}>
              {STATUSES.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>Napomena</label>
          <textarea value={form.note} onChange={set('note')} rows={3} />
        </div>

        <div className="flex">
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Čuvanje…' : 'Sačuvaj'}</button>
          <Link to="/matice" className="btn btn-secondary">Otkaži</Link>
        </div>
      </form>
    </div>
  );
}
