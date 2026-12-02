import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold text-slate-900 dark:text-zinc-100">SmartLMS</span>
          <span className="text-xs text-slate-400">• AI-Native Learning Operating System</span>
        </div>
        <div className="flex items-center gap-6 text-xs text-slate-500 dark:text-zinc-400">
          <Link to="/courses" className="hover:text-indigo-500">Catalog</Link>
          <Link to="/verify/SLMS-2026-DEMO01" className="hover:text-indigo-500">Verify Certificate</Link>
          <Link to="/login" className="hover:text-indigo-500">Instructor Portal</Link>
          <span>© {new Date().getFullYear()} SmartLMS</span>
        </div>
      </div>
    </footer>
  );
}
