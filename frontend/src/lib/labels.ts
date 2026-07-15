import type { MarkingColor, Recommendation, QueenStatus, Origin } from '../types';

export const markingLabel: Record<MarkingColor, string> = {
  bela: 'Bela',
  zuta: 'Žuta',
  crvena: 'Crvena',
  zelena: 'Zelena',
  plava: 'Plava',
  neoznacena: 'Neoznačena',
};

export const recommendationLabel: Record<Recommendation, string> = {
  zadrzati: 'Zadržati',
  pratiti: 'Pratiti',
  zameniti: 'Zameniti',
  hitno_zameniti: 'Hitno zameniti',
  dodati: 'Dodati novu maticu',
};

export const statusLabel: Record<QueenStatus, string> = {
  aktivna: 'Aktivna',
  uginula: 'Uginula',
  prodata: 'Prodata',
};

export const originLabel: Record<Origin, string> = {
  kupljena: 'Kupljena',
  rojena: 'Rojena',
  selekcionisana: 'Selekcionisana',
  nepoznato: 'Nepoznato',
};

// Boja obeležavanja na osnovu godine izleganja (isto pravilo kao na backendu).
export function markingColorForYear(year: number): MarkingColor {
  const map: Record<number, MarkingColor> = {
    1: 'bela', 6: 'bela',
    2: 'zuta', 7: 'zuta',
    3: 'crvena', 8: 'crvena',
    4: 'zelena', 9: 'zelena',
    5: 'plava', 0: 'plava',
  };
  return map[year % 10] ?? 'neoznacena';
}
