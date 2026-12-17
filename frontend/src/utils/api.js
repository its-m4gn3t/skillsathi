import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const AUTH_REQUEST_PATHS = ['/auth/login', '/auth/register'];

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Storage may be unavailable (private mode / SSR).
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || '');
    const isAuthRequest = AUTH_REQUEST_PATHS.some(
      (path) => url === path || url.endsWith(path)
    );

    if (status === 401 && !isAuthRequest) {
      try {
        const hadToken = Boolean(localStorage.getItem('token'));
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        if (hadToken && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('auth:unauthorized'));
        }
      } catch {
        // Ignore storage errors; the store still clears in-memory auth.
      }
    }

    return Promise.reject(error);
  }
);

export default api;
