import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { KeyRound, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Button } from '../../components/ui/Button';

export function ForgotPasswordPage() {
  const [params] = useSearchParams();
  const initialToken = params.get('token') || '';

  const [email, setEmail] = useState('');
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState(initialToken ? 'reset' : 'request');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      if (data.demoResetToken) {
        setToken(data.demoResetToken);
        setStep('reset');
        toast('Demo mode: Reset token pre-filled!', { icon: '🔑' });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', { token, password: newPassword });
      toast.success(data.message);
      setStep('done');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-8 shadow-xl">
        <h1 className="text-xl font-bold text-slate-900 dark:text-zinc-100">Reset Password</h1>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 mb-6">
          {step === 'request'
            ? 'Enter your email to generate a password reset token.'
            : step === 'reset'
            ? 'Enter your reset token and choose a new password.'
            : 'Password updated!'}
        </p>

        {step === 'request' && (
          <form onSubmit={handleRequest} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@smartlms.io"
                className="w-full h-10 pl-9 pr-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
              />
            </div>
            <Button type="submit" loading={loading} className="w-full">
              Send Reset Link
            </Button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Reset Token</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-xs font-mono bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
              />
            </div>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 chars)"
                className="w-full h-10 pl-9 pr-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
              />
            </div>
            <Button type="submit" loading={loading} className="w-full">
              Update Password
            </Button>
          </form>
        )}

        {step === 'done' && (
          <Link to="/login">
            <Button className="w-full">Return to Sign In</Button>
          </Link>
        )}
      </div>
    </div>
  );
}
