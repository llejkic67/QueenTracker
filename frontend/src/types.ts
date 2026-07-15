// Tipovi koji odgovaraju podacima iz backend API-ja.

export type Role = 'pcelar' | 'admin';
export type QueenStatus = 'aktivna' | 'uginula' | 'prodata';
export type MarkingColor = 'bela' | 'zuta' | 'crvena' | 'zelena' | 'plava' | 'neoznacena';
export type Origin = 'kupljena' | 'rojena' | 'selekcionisana' | 'nepoznato';
export type Recommendation = 'zadrzati' | 'pratiti' | 'zameniti' | 'hitno_zameniti' | 'dodati';
export type AssignmentStatus = 'active' | 'ended';

export interface User {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  profile_image: string | null;
}

export interface CatalogItem {
  id: number;
  name: string;
  is_active?: boolean;
}

export interface Hive {
  id: number;
  code: string;
  apiary_name: string;
  location: string | null;
  note: string | null;
  hive_type_id: number;
  hive_type_name?: string;
  is_archived?: boolean;
  created_at?: string;
  active_queen_id?: number | null;
  active_queen_code?: string | null;
  active_queen_color?: MarkingColor | null;
  last_score?: string | null;
}

export interface Queen {
  id: number;
  queen_code: string;
  breed_id: number;
  breed_name?: string;
  birth_year: number;
  marking_color: MarkingColor;
  origin: Origin;
  status: QueenStatus;
  note: string | null;
  is_archived?: boolean;
  current_hive_id?: number | null;
  current_hive_code?: string | null;
  avg_score?: string | null;
}

export interface Assignment {
  id: number;
  queen_id: number;
  hive_id: number;
  assigned_at: string;
  ended_at: string | null;
  assignment_status: AssignmentStatus;
  note: string | null;
  queen_code?: string;
  hive_code?: string;
  marking_color?: MarkingColor;
  apiary_name?: string;
}

export interface QualityCheck {
  id: number;
  assignment_id: number;
  checked_by: number;
  check_date: string;
  queen_seen: number | boolean;
  eggs_seen: number | boolean;
  brood_score: number;
  laying_score: number;
  calmness_score: number;
  productivity_score: number;
  health_score: number;
  total_score: string;
  recommendation: Recommendation;
  note: string | null;
  queen_code?: string;
  hive_code?: string;
}
