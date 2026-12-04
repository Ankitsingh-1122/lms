import { create } from 'zustand';

const STORAGE_KEY = 'smartlms_auth_session';

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { user: null, accessToken: null, refreshToken: null };
    const parsed = JSON.parse(raw);
    return {
      user: parsed.user || null,
      accessToken: parsed.accessToken || null,
      refreshToken: parsed.refreshToken || null,
    };
  } catch {
    return { user: null, accessToken: null, refreshToken: null };
  }
}

function writeStoredAuth(data) {
  try {
    if (!data || (!data.accessToken && !data.user)) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // ignore storage errors
  }
}

const initial = readStoredAuth();

export const useAuthStore = create((set, get) => ({
  user: initial.user,
  accessToken: initial.accessToken,
  refreshToken: initial.refreshToken,
  isInitialized: Boolean(initial.accessToken && initial.user),
  setAuth: (user, accessToken, refreshToken) => {
    const nextRefresh = refreshToken !== undefined ? refreshToken : get().refreshToken;
    writeStoredAuth({ user, accessToken, refreshToken: nextRefresh });
    set({ user, accessToken, refreshToken: nextRefresh, isInitialized: true });
  },
  updateUser: (partial) =>
    set((state) => {
      const nextUser = state.user ? { ...state.user, ...partial } : null;
      writeStoredAuth({ user: nextUser, accessToken: state.accessToken, refreshToken: state.refreshToken });
      return { user: nextUser };
    }),
  clearAuth: () => {
    writeStoredAuth(null);
    set({ user: null, accessToken: null, refreshToken: null, isInitialized: true });
  },
  markInitialized: () => set({ isInitialized: true }),
}));
