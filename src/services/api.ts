import axios, { isAxiosError } from 'axios'
import { tokenStore } from '@/lib/tokenStore'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Joint le JWT à chaque requête.
api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Ces routes renvoient 401 pour de mauvais identifiants : ce n'est pas une session expirée.
const PUBLIC_AUTH_URLS = ['api/auth/login', 'api/auth/register', 'api/auth/itsme', 'api/auth/echange', 'api/auth/eid/'];

let onUnauthorized: (() => void) | null = null;

// Défini par le routeur (évite un import circulaire api -> router -> useAuth -> api).
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

// Token expiré ou invalide : on l'efface et on prévient le routeur.
api.interceptors.response.use(undefined, (error) => {
  if (
    isAxiosError(error) &&
    error.response?.status === 401 &&
    !PUBLIC_AUTH_URLS.some((url) => error.config?.url?.includes(url)) &&
    tokenStore.get()
  ) {
    tokenStore.clear();
    onUnauthorized?.();
  }
  return Promise.reject(error);
});

export default api
