import confetti from 'canvas-confetti';

export function triggerCelebrationConfetti() {
  try {
    confetti({
      particleCount: 70,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#6366f1', '#ec4899', '#38bdf8', '#10b981'],
    });
  } catch {
    // ignore in headless/no-canvas environments
  }
}
