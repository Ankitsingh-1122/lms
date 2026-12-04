import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { backendOrigin, resolveApiBase } from './backendUrl';

const API_BASE = resolveApiBase();
// Fallback lane: if the primary base can't be reached (e.g. tunneled path filtered),
// transparently retry once against the other one (direct API host vs same-origin /api proxy).
const ALT_API_BASE = API_BASE.startsWith('http')
  ? `${window.location.origin}/api`
  : backendOrigin()
  ? `${backendOrigin()}/api`
  : '/api';

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    // Sandbox previews whose proxy strips credential headers: also carry the token
    // as a query param — the server accepts it as a last-resort channel.
    config.params = { ...(config.params || {}), access_token: token };
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    // Pure network failure (DNS/timeout/tunnel filtered the request): retry once on the alternate base.
    if (!error.response && original && !original._altRetried && original.baseURL) {
      original._altRetried = true;
      const alt = original.baseURL === API_BASE ? ALT_API_BASE : API_BASE;
      try {
        return await api.request({ ...original, baseURL: alt });
      } catch (altErr) {
        error = altErr;
      }
    }
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes('/auth/login') &&
      !original.url?.includes('/auth/register') &&
      !original.url?.includes('/auth/refresh')
    ) {
      original._retry = true;
      try {
        const storedRefresh = useAuthStore.getState().refreshToken;
        if (!refreshPromise) {
          const refreshBody = storedRefresh ? { refreshToken: storedRefresh } : {};
          const postRefresh = (base) =>
            axios.post(`${base}/auth/refresh`, refreshBody, { withCredentials: true });
          refreshPromise = (async () => {
            try {
              return await postRefresh(API_BASE);
            } catch (err) {
              if (ALT_API_BASE !== API_BASE) {
                return postRefresh(ALT_API_BASE);
              }
              throw err;
            }
          })().finally(() => {
            refreshPromise = null;
          });
        }
        const { data } = await refreshPromise;
        useAuthStore.getState().setAuth(data.user, data.accessToken, data.refreshToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (refreshErr) {
        useAuthStore.getState().clearAuth();
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
