import axios from 'axios';

export const STORAGE_KEY = 'boxoffice.auth';
export const SESSION_EXPIRED = 'auth:expired';

export const readSession = () => {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return session?.token && session?.user ? session : null;
  } catch {
    return null;
  }
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const session = readSession();
  if (session) config.headers.Authorization = `Bearer ${session.token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? '';
    // A 401 from login means wrong credentials, which the form shows inline.
    if (error.response?.status === 401 && !url.startsWith('/api/auth/')) {
      localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event(SESSION_EXPIRED));
    }
    return Promise.reject(error);
  },
);

/** Turns FastAPI's `detail` (string or validation list) into readable text. */
export const errorMessage = (error) => {
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail
      .map(({ loc = [], msg }) => {
        const field = loc.filter((part) => part !== 'body' && part !== 'query').join('.');
        return field ? `${field}: ${msg}` : msg;
      })
      .join('\n');
  }
  if (detail) return JSON.stringify(detail);
  if (!error.response) return 'Cannot reach the server. Check that the API is running and allows this origin (CORS).';
  return `Request failed (${error.response.status}).`;
};

export default api;
