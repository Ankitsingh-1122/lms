import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { connectSocket } from '../../services/socket';
import { AnimatedGridPattern } from '../../components/magicui/AnimatedGridPattern';
import { BorderBeam } from '../../components/magicui/BorderBeam';
import { BlurFade } from '../../components/magicui/BlurFade';
import { ShimmerButton } from '../../components/magicui/ShimmerButton';

const DEMO_USERS = [
  { label: 'Student Demo', email: 'student1@smartlms.io', password: 'Password123!' },
  { label: 'Instructor Demo', email: 'instructor2@smartlms.io', password: 'Password123!' },
  { label: 'Admin Demo', email: 'admin@smartlms.io', password: 'Password123!' },
];

export function LoginPage() {
  const [email, setEmail] = useState('student1@smartlms.io');
  const [password, setPassword] = useState('Password123!');
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setAuth(data.user, data.accessToken, data.refreshToken);
      connectSocket(data.accessToken);
      toast.success(`Welcome back, ${data.user.name}!`);

      const from = location.state?.from?.pathname;
      const roleDest =
        data.user.role === 'admin'
          ? '/dashboard/admin'
          : data.user.role === 'instructor'
          ? '/dashboard/instructor'
          : '/dashboard/student';

      const isDashboardRedirect = from?.startsWith('/dashboard/');
      if (from && !isDashboardRedirect) return navigate(from, { replace: true });

      navigate(roleDest, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 overflow-hidden">
      <AnimatedGridPattern numSquares={24} maxOpacity={0.2} className="lab-bg text-indigo-500/30" />
      <BlurFade className="w-full max-w-md relative z-10">
        <div className="relative rounded-2xl border border-border bg-card/90 backdrop-blur-xl p-8 shadow-2xl overflow-hidden">
          <BorderBeam size={80} duration={9} colorFrom="#6366f1" colorTo="#ec4899" />
          <div className="flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-pink-500 flex items-center justify-center text-white shadow-md">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">Welcome back</h1>
              <p className="text-xs text-muted-foreground">Sign in to continue your learning journey</p>
            </div>
          </div>

          <div className="mb-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-2">
              Quick Demo Accounts
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_USERS.map((d) => (
                <button
                  key={d.label}
                  type="button"
                  onClick={async () => {
                    setEmail(d.email);
                    setPassword(d.password);
                    setLoading(true);
                    try {
                      const { data } = await api.post('/auth/login', {
                        email: d.email,
                        password: d.password,
                      });
                      setAuth(data.user, data.accessToken, data.refreshToken);
                      connectSocket(data.accessToken);
                      toast.success(`Signed in as ${data.user.name}!`);
                      const roleDest =
                        data.user.role === 'admin'
                          ? '/dashboard/admin'
                          : data.user.role === 'instructor'
                          ? '/dashboard/instructor'
                          : '/dashboard/student';
                      navigate(roleDest, { replace: true });
                    } catch (err) {
                      if (err.response?.status === 401) {
                        try {
                          await api.post('/auth/seed-reset');
                          const { data } = await api.post('/auth/login', {
                            email: d.email,
                            password: d.password,
                          });
                          setAuth(data.user, data.accessToken, data.refreshToken);
                          connectSocket(data.accessToken);
                          toast.success(`Signed in as ${data.user.name}!`);
                          const roleDest =
                            data.user.role === 'admin'
                              ? '/dashboard/admin'
                              : data.user.role === 'instructor'
                              ? '/dashboard/instructor'
                              : '/dashboard/student';
                          navigate(roleDest, { replace: true });
                          return;
                        } catch {
                          // fallback toast below
                        }
                      }
                      toast.error(
                        err.response?.data?.message ||
                          (err.response
                            ? `Demo sign in failed (HTTP ${err.response.status})`
                            : `Network error — API unreachable (${err.message})`)
                      );
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="px-2 py-1.5 rounded-lg text-[11px] font-medium border border-border bg-muted/50 hover:border-indigo-500 text-foreground cursor-pointer transition-colors"
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-xl text-sm bg-muted/40 border border-border focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-muted-foreground">Password</label>
                <Link to="/forgot-password" className="text-xs text-indigo-500 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-xl text-sm bg-muted/40 border border-border focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </div>

            <ShimmerButton
              type="submit"
              disabled={loading}
              background="rgba(79, 70, 229, 1)"
              className="w-full py-2.5"
            >
              {loading ? 'Signing in...' : 'Sign in'} <ArrowRight className="w-4 h-4" />
            </ShimmerButton>
          </form>

          <p className="text-xs text-center text-muted-foreground mt-6">
            New to SmartLMS?{' '}
            <Link to="/register" className="text-indigo-500 font-medium hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </BlurFade>
    </div>
  );
}
