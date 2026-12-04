import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, Sparkles, User } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { connectSocket } from '../../services/socket';
import { AnimatedGridPattern } from '../../components/magicui/AnimatedGridPattern';
import { BorderBeam } from '../../components/magicui/BorderBeam';
import { BlurFade } from '../../components/magicui/BlurFade';
import { ShimmerButton } from '../../components/magicui/ShimmerButton';

export function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      setAuth(data.user, data.accessToken, data.refreshToken);
      connectSocket(data.accessToken);
      toast.success('Account created! Welcome to SmartLMS.');
      navigate(
        data.user.role === 'admin'
          ? '/dashboard/admin'
          : data.user.role === 'instructor'
          ? '/dashboard/instructor'
          : '/dashboard/student'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 overflow-hidden">
      <AnimatedGridPattern numSquares={24} maxOpacity={0.2} className="lab-bg text-indigo-500/30" />
      <BlurFade className="w-full max-w-md relative z-10">
        <div className="relative rounded-2xl border border-border bg-card/90 backdrop-blur-xl p-8 shadow-2xl overflow-hidden">
          <BorderBeam size={80} duration={9} colorFrom="#6366f1" colorTo="#38bdf8" />
          <div className="flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-pink-500 flex items-center justify-center text-white shadow-md">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">Create your account</h1>
              <p className="text-xs text-muted-foreground">Start learning or teaching on SmartLMS</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-muted/60 border border-border">
              {['student', 'instructor', 'admin'].map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setForm({ ...form, role })}
                  className={`py-2 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                    form.role === role
                      ? 'bg-card text-indigo-500 shadow-xs'
                      : 'text-muted-foreground'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Alex Rivera"
                  className="w-full h-10 pl-9 pr-3 rounded-xl text-sm bg-muted/40 border border-border focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="alex@example.com"
                  className="w-full h-10 pl-9 pr-3 rounded-xl text-sm bg-muted/40 border border-border focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 6 characters"
                  className="w-full h-10 pl-9 pr-3 rounded-xl text-sm bg-muted/40 border border-border focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </div>

            <ShimmerButton type="submit" disabled={loading} background="rgba(79, 70, 229, 1)" className="w-full py-2.5">
              {loading ? 'Creating Account...' : 'Create Account'} <ArrowRight className="w-4 h-4" />
            </ShimmerButton>
          </form>

          <p className="text-xs text-center text-muted-foreground mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-indigo-500 font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </BlurFade>
    </div>
  );
}
