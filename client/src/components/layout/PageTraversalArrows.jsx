import React, { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export function PageTraversalArrows({ variant = 'navbar' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);

  const pages = useMemo(() => {
    const base = [
      { path: '/', label: 'Home' },
      { path: '/courses', label: 'Catalog' },
      { path: '/courses/introduction-to-ai', label: 'Course Video' },
      { path: '/verify/SLMS-2026-DEMO01', label: 'Verify Cert' },
    ];

    if (!user) {
      return [
        ...base,
        { path: '/login', label: 'Sign In' },
        { path: '/register', label: 'Sign Up' },
      ];
    }

    if (user.role === 'admin') {
      return [
        ...base,
        { path: '/dashboard/student', label: 'Student Portal' },
        { path: '/dashboard/instructor', label: 'Instructor Studio' },
        { path: '/dashboard/admin', label: 'Admin Center' },
      ];
    }

    if (user.role === 'instructor') {
      return [
        ...base,
        { path: '/dashboard/student', label: 'Student Portal' },
        { path: '/dashboard/instructor', label: 'Instructor Studio' },
      ];
    }

    return [
      ...base,
      { path: '/dashboard/student', label: 'Student Portal' },
    ];
  }, [user]);

  const currentIndex = useMemo(() => {
    const exact = pages.findIndex((p) => p.path === location.pathname);
    if (exact !== -1) return exact;
    if (location.pathname.startsWith('/courses/')) {
      return pages.findIndex((p) => p.path.startsWith('/courses/'));
    }
    if (location.pathname.startsWith('/learn/')) {
      return pages.findIndex((p) => p.path.startsWith('/courses/'));
    }
    if (location.pathname.startsWith('/verify/')) {
      return pages.findIndex((p) => p.path.startsWith('/verify/'));
    }
    return 0;
  }, [location.pathname, pages]);

  const prevPage = pages[(currentIndex - 1 + pages.length) % pages.length];
  const nextPage = pages[(currentIndex + 1) % pages.length];
  const currentLabel = pages[currentIndex]?.label || 'Page';

  if (variant === 'floating') {
    return (
      <div className="fixed bottom-5 right-5 z-40 flex items-center gap-1.5 p-1.5 rounded-2xl border border-border bg-card/90 backdrop-blur-xl shadow-xl">
        <button
          type="button"
          onClick={() => navigate(prevPage.path)}
          title={`Previous Page: ${prevPage.label}`}
          aria-label={`Previous Page: ${prevPage.label}`}
          className="w-9 h-9 rounded-xl flex items-center justify-center border border-border bg-muted/60 hover:bg-indigo-600 hover:text-white hover:border-indigo-500 text-foreground transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <span className="px-2.5 text-xs font-medium text-muted-foreground select-none hidden sm:inline">
          {currentLabel} <span className="opacity-60">({currentIndex + 1}/{pages.length})</span>
        </span>

        <button
          type="button"
          onClick={() => navigate(nextPage.path)}
          title={`Next Page: ${nextPage.label}`}
          aria-label={`Next Page: ${nextPage.label}`}
          className="w-9 h-9 rounded-xl flex items-center justify-center border border-border bg-muted/60 hover:bg-indigo-600 hover:text-white hover:border-indigo-500 text-foreground transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-border bg-muted/50">
      <button
        type="button"
        onClick={() => navigate(prevPage.path)}
        title={`Previous Page: ${prevPage.label}`}
        aria-label={`Previous Page: ${prevPage.label}`}
        className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className="px-1.5 text-[11px] font-medium text-muted-foreground hidden xl:inline select-none">
        {currentLabel}
      </span>
      <button
        type="button"
        onClick={() => navigate(nextPage.path)}
        title={`Next Page: ${nextPage.label}`}
        aria-label={`Next Page: ${nextPage.label}`}
        className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors cursor-pointer"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
