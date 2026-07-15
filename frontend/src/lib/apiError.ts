import axios from 'axios';

// Izvuci poruku greške iz axios odgovora (ili vrati podrazumevanu).
export function apiError(err: unknown, fallback = 'Došlo je do greške'): string {
  if (axios.isAxiosError(err)) return err.response?.data?.message ?? fallback;
  return fallback;
}

// Izvuci mapu grešaka po poljima (za prikaz ispod input-a).
export function apiErrors(err: unknown): Record<string, string> {
  if (axios.isAxiosError(err)) return err.response?.data?.errors ?? {};
  return {};
}
