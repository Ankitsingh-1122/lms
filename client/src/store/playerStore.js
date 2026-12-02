import { create } from 'zustand';

export const usePlayerStore = create((set) => ({
  playbackRate: 1,
  isAiDrawerOpen: false,
  activeTab: 'overview', // overview | notes | qa | flashcards
  setPlaybackRate: (playbackRate) => set({ playbackRate }),
  setAiDrawerOpen: (isAiDrawerOpen) => set({ isAiDrawerOpen }),
  setActiveTab: (activeTab) => set({ activeTab }),
}));
