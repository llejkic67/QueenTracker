import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../../api/client';
import type { CatalogItem } from '../../types';
import { apiError, apiErrors } from '../../lib/apiError';

export default function HiveFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [types, setTypes] = useState<CatalogItem[]>([]);
  const [form, setForm] = useState({ code: '', hive_type_id: '', apiary_name: '', location: '', note: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/dictionaries/hive-types').then((r) => setTypes(r.data.hive_types));
    if (editing) {
      api
        .get(`/hive/${id}`)
        .then((r) => {
          const h = r.data.hive;
          setForm({ code: h.code, hive_type_id: String(h.hive_type_id), apiary_name: h.apiary_name, location: h.location ?? '', note: h.note ?? '' });
        })
        .catch((e) => setError(apiError(e)));
    }
  }, [id, editing]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setErrors({});
    setSaving(true);
    try {
      const payload = { ...form, hive_type_id: Number(form.hive_type_id) };
      if (editing) await api.put(`/hive/${id}`, payload);
      else await api.post('/hive', payload);
      navigate('/kosnice');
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
      <p className="mt-1"><Link to="/kosnice">← Nazad na košnice</Link></p>
      <h1>{editing ? 'Izmena košnice' : 'Nova košnica'}</h1>

      <form className="card form-wide" onSubmit={submit} style={{ marginTop: '1rem' }}>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-row">
          <div className="form-group">
            <label>Oznaka košnice *</label>
            <input value={form.code} onChange={set('code')} placeholder="npr. A01" />
            {errors.code && <div className="form-error">{errors.code}</div>}
          </div>
          <div className="form-group">
            <label>Tip košnice *</label>
            <select value={form.hive_type_id} onChange={set('hive_type_id')}>
              <option value="">— izaberi —</option>
              {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {errors.hive_type_id && <div className="form-error">{errors.hive_type_id}</div>}
          </div>
        </div>
        <div className="form-group">
          <label>Naziv pčelinjaka *</label>
          <input value={form.apiary_name} onChange={set('apiary_name')} placeholder="npr. Bagremova paša 2026" />
          {errors.apiary_name && <div className="form-error">{errors.apiary_name}</div>}
        </div>
        <div className="form-group">
          <label>Lokacija</label>
          <input value={form.location} onChange={set('location')} placeholder="mesto / adresa" />
        </div>
        <div className="form-group">
          <label>Napomena</label>
          <textarea value={form.note} onChange={set('note')} rows={3} />
        </div>
        <div className="flex">
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Čuvanje…' : 'Sačuvaj'}</button>
          <Link to="/kosnice" className="btn btn-secondary">Otkaži</Link>
        </div>
      </form>
    </div>
  );
}
