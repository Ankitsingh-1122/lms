import { create } from 'zustand';

const storedTheme = typeof window !== 'undefined' ? localStorage.getItem('smartlms-theme') || 'dark' : 'dark';

if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('dark', storedTheme === 'dark');
}

export const useThemeStore = create((set) => ({
  theme: storedTheme,
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('smartlms-theme', next);
      document.documentElement.classList.toggle('dark', next === 'dark');
      return { theme: next };
    }),
}));
