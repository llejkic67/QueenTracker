import type { MarkingColor, Recommendation, QueenStatus, AssignmentStatus } from '../types';
import { markingLabel, recommendationLabel, statusLabel } from '../lib/labels';

export function MarkingBadge({ color }: { color: MarkingColor }) {
  return <span className={`badge mark-${color}`}>{markingLabel[color]}</span>;
}

export function RecommendationBadge({ value }: { value: Recommendation }) {
  return <span className={`badge rec-${value}`}>{recommendationLabel[value]}</span>;
}

export function StatusBadge({ value }: { value: QueenStatus | AssignmentStatus }) {
  const label =
    value === 'active' ? 'Aktivna' : value === 'ended' ? 'Završena' : statusLabel[value];
  return <span className={`badge status-${value}`}>{label}</span>;
}

// Ocena 1–5 obojena po pragovima (isti kao za preporuke).
export function ScoreBadge({ score }: { score: number | string | null | undefined }) {
  if (score === null || score === undefined) return <span className="muted">—</span>;
  const n = Number(score);
  const cls =
    n >= 4 ? 'rec-zadrzati' : n >= 3 ? 'rec-pratiti' : n >= 2 ? 'rec-zameniti' : 'rec-hitno_zameniti';
  return <span className={`badge ${cls}`}>{n.toFixed(2)}</span>;
}
