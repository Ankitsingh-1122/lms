import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import api from './services/api';
import { useAuthStore } from './store/authStore';
import { connectSocket } from './services/socket';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { ScrollProgress } from './components/magicui/ScrollProgress';

import { LandingPage } from './pages/public/LandingPage';
import { CatalogPage } from './pages/public/CatalogPage';
import { CourseDetailPage } from './pages/public/CourseDetailPage';
import { VerifyCertificatePage } from './pages/public/VerifyCertificatePage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { CoursePlayerPage } from './pages/student/CoursePlayerPage';
import { InstructorDashboardPage } from './pages/instructor/InstructorDashboardPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

export default function App() {
  const { setAuth, clearAuth, markInitialized } = useAuthStore();

  useEffect(() => {
    let mounted = true;
    async function restoreSession() {
      const state = useAuthStore.getState();
      const hadStoredSession = Boolean(state.accessToken || state.refreshToken || state.user);
      // If we already have a stored accessToken, verify /me first so iframe cookies aren't required
      if (state.accessToken) {
        try {
          const { data } = await api.get('/auth/me');
          if (mounted && data?.user) {
            setAuth(data.user, state.accessToken, state.refreshToken);
            connectSocket(state.accessToken);
            return;
          }
        } catch {
          // fall through to refresh token check
        }
      }

      try {
        const { data } = await api.post(
          '/auth/refresh',
          state.refreshToken ? { refreshToken: state.refreshToken } : {}
        );
        if (mounted && data?.user) {
          setAuth(data.user, data.accessToken, data.refreshToken);
          connectSocket(data.accessToken);
        } else if (mounted) {
          markInitialized();
        }
      } catch {
        if (mounted) {
          clearAuth();
          if (hadStoredSession) {
            toast('Demo session expired after a database re-seed — sign in again with one click.', {
              icon: 'ℹ️',
            });
          }
        }
      }
    }
    restoreSession();
    return () => {
      mounted = false;
    };
  }, [setAuth, clearAuth, markInitialized]);

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <ScrollProgress />
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/courses" element={<CatalogPage />} />
            <Route path="/courses/:slug" element={<CourseDetailPage />} />
            <Route path="/verify/:certificateId" element={<VerifyCertificatePage />} />
            <Route path="/verify" element={<Navigate to="/verify/SLMS-2026-DEMO01" replace />} />

            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ForgotPasswordPage />} />

            <Route
              path="/dashboard/student"
              element={
                <ProtectedRoute roles={['student', 'instructor', 'admin']}>
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/learn/:slug"
              element={<CoursePlayerPage />}
            />
            <Route
              path="/dashboard/instructor"
              element={
                <ProtectedRoute roles={['instructor', 'admin']}>
                  <InstructorDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
      <Toaster
        position="top-right"
        toastOptions={{
          className: 'dark:bg-zinc-900 dark:text-zinc-100 border border-border text-sm',
        }}
      />
    </BrowserRouter>
  );
}
