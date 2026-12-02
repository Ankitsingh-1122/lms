import React, { useCallback, useRef } from 'react';
import { Moon, Sun } from 'lucide-react';
import { flushSync } from 'react-dom';
import { cn } from '../../lib/utils';
import { useThemeStore } from '../../store/themeStore';

export function AnimatedThemeToggler({ className, duration = 420 }) {
  const theme = useThemeStore((s) => s.theme);
  const toggleThemeState = useThemeStore((s) => s.toggleTheme);
  const buttonRef = useRef(null);

  const handleToggle = useCallback(() => {
    const button = buttonRef.current;
    if (!button || document.documentElement.dataset.magicuiThemeVt === 'active') return;

    if (typeof document.startViewTransition !== 'function') {
      toggleThemeState();
      return;
    }

    const { top, left, width, height } = button.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxRadius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));
    const toRadius = (r) => `${(r / (Math.hypot(vw, vh) / Math.SQRT2)) * 100}%`;
    const cx = `${(x / vw) * 100}%`;
    const cy = `${(y / vh) * 100}%`;
    const clipPath = [`circle(0% at ${cx} ${cy})`, `circle(${toRadius(maxRadius)} at ${cx} ${cy})`];

    const root = document.documentElement;
    root.dataset.magicuiThemeVt = 'active';
    root.style.setProperty('--magicui-theme-toggle-vt-duration', `${duration}ms`);
    root.style.setProperty('--magicui-theme-vt-clip-from', clipPath[0]);

    const cleanup = () => {
      delete root.dataset.magicuiThemeVt;
      root.style.removeProperty('--magicui-theme-toggle-vt-duration');
      root.style.removeProperty('--magicui-theme-vt-clip-from');
    };

    const transition = document.startViewTransition(() => {
      flushSync(() => toggleThemeState());
    });
    transition?.finished?.finally(cleanup).catch(() => {});
    transition?.ready
      ?.then(() => {
        document.documentElement.animate(
          { clipPath },
          { duration, easing: 'ease-in-out', fill: 'forwards', pseudoElement: '::view-transition-new(root)' }
        );
      })
      .catch(() => {});
  }, [duration, toggleThemeState]);

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={handleToggle}
      aria-label="Toggle theme"
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'p-2 rounded-xl border border-border bg-card text-foreground hover:bg-accent transition-colors cursor-pointer',
        className
      )}
    >
      {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
    </button>
  );
}
