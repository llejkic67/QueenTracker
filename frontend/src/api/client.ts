import axios from 'axios';

// Jedna axios instanca za ceo frontend.
// baseURL '/api' — dev server (Vite proxy) prosleđuje to backendu na :3001.
const api = axios.create({ baseURL: '/api' });

// Pre SVAKOG zahteva zakači JWT iz localStorage-a (ako korisnik ima token).
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
