import { useState } from 'react';
import type { MarkingColor } from '../types';
import { markingColorForYear } from '../lib/labels';
import { MarkingBadge } from '../components/badges';

const RULES: { digits: string; color: MarkingColor }[] = [
  { digits: '1 ili 6', color: 'bela' },
  { digits: '2 ili 7', color: 'zuta' },
  { digits: '3 ili 8', color: 'crvena' },
  { digits: '4 ili 9', color: 'zelena' },
  { digits: '5 ili 0', color: 'plava' },
];

export default function GuidePage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const color = markingColorForYear(year);

  return (
    <div>
      <h1>Vodič za obeležavanje matica</h1>
      <p className="muted">
        Boja oznake matice određuje se po godini izleganja, u ciklusu od 5 godina
        (međunarodni pčelarski standard).
      </p>

      <div className="card-grid" style={{ marginTop: '1.25rem' }}>
        {RULES.map((r) => (
          <div className="card flex-between" key={r.color}>
            <span>Godina se završava na <strong>{r.digits}</strong></span>
            <MarkingBadge color={r.color} />
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3>Izračunaj boju za godinu</h3>
        <div className="flex">
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            style={{ width: 130, padding: '0.5rem 0.6rem', borderRadius: 9, border: '1px solid var(--border)' }}
          />
          <span style={{ fontSize: '1.3rem' }}>→</span>
          <MarkingBadge color={color} />
        </div>
      </div>
    </div>
  );
}
