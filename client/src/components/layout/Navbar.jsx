import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, LayoutDashboard, LogOut, Menu, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { NotificationBell } from './NotificationBell';
import { PageTraversalArrows } from './PageTraversalArrows';
import { RainbowButton } from '../magicui/RainbowButton';
import api from '../../services/api';
import { disconnectSocket } from '../../services/socket';
import toast from 'react-hot-toast';

export function Navbar() {
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath = user
    ? user.role === 'admin'
      ? '/dashboard/admin'
      : user.role === 'instructor'
      ? '/dashboard/instructor'
      : '/dashboard/student'
    : '/login';

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/courses${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`);
  };

  const handleLogout = async () => {
    const storedRefresh = useAuthStore.getState().refreshToken;
    try {
      await api.post('/auth/logout', storedRefresh ? { refreshToken: storedRefresh } : {});
    } catch {
      // ignore
    }
    disconnectSocket();
    clearAuth();
    toast.success('Signed out');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-pink-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-bold text-lg tracking-tight text-foreground">
              Smart<span className="bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent">LMS</span>
            </span>
          </Link>

          <PageTraversalArrows variant="navbar" />

          <nav className="hidden md:flex items-center gap-1">
            <Link
              to="/courses"
              className="px-3 py-1.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              Catalog
            </Link>
            <Link
              to="/verify/SLMS-2026-DEMO01"
              className="px-3 py-1.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Verify Credential
            </Link>
          </nav>
        </div>

        <form onSubmit={handleSearch} className="hidden lg:flex flex-1 max-w-sm relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses, AI, MERN, Figma..."
            className="w-full h-9 pl-9 pr-3 rounded-xl text-sm bg-muted/60 border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all"
          />
        </form>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          {user ? (
            <>
              <NotificationBell />
              <Link to={dashboardPath} className="hidden sm:block">
                <Button variant="outline" size="sm">
                  <LayoutDashboard className="w-3.5 h-3.5 text-indigo-500" />
                  <span className="capitalize">{user.role} Portal</span>
                </Button>
              </Link>
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-border">
                <img
                  src={user.avatar || `https://api.dicebear.com/9.x/avataaars/svg?seed=${user.name}`}
                  alt={user.name}
                  className="w-8 h-8 rounded-full border border-border bg-muted"
                />
                <div className="hidden xl:block text-left">
                  <p className="text-xs font-semibold text-foreground leading-none">{user.name}</p>
                  <Badge variant="indigo" className="mt-1 text-[10px] py-0 px-1.5 capitalize">
                    {user.role}
                  </Badge>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" size="sm">Sign in</Button>
              </Link>
              <Link to="/register">
                <RainbowButton size="sm">Get Started</RainbowButton>
              </Link>
            </div>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl border border-border text-foreground"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden px-4 pb-4 space-y-2 border-t border-border pt-3 bg-background">
          <Link to="/courses" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-accent">
            <BookOpen className="w-4 h-4" /> Explore Catalog
          </Link>
          <Link to="/verify/SLMS-2026-DEMO01" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-accent">
            <ShieldCheck className="w-4 h-4" /> Verify Certificate
          </Link>
          {user ? (
            <>
              <Link to={dashboardPath} onClick={() => setMobileOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-indigo-500 bg-indigo-500/10">
                <LayoutDashboard className="w-4 h-4" /> {user.role} Portal
              </Link>
              <button onClick={handleLogout} className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-rose-500 hover:bg-rose-500/10">
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                <Button variant="outline" className="w-full">Sign in</Button>
              </Link>
              <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                <Button className="w-full">Get Started</Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
