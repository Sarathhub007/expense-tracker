import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/format';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register(form);
        toast.success('Account created');
      }
      navigate('/dashboard');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (email, password) => {
    setMode('login');
    setForm({ name: '', email, password });
  };

  const handleGoogle = () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) {
      toast('Google sign-in is not configured yet.');
    } else {
      toast('Connect the Google Identity Services button to /api/auth/google.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-[#f8f9fa] dark:bg-[#0f1115]">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-9 h-9 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-bold text-sm">
            E
          </div>
          <h1 className="text-xl font-semibold tracking-tight">
            {mode === 'login' ? 'Sign in to Expense Tracker' : 'Create an account'}
          </h1>
          <p className="text-xs muted">
            {mode === 'login'
              ? 'Enter your email and password to continue.'
              : 'Track your daily expenses and monthly budgets.'}
          </p>
        </div>

        <div className="card p-6 space-y-4">
          <button type="button" onClick={handleGoogle} className="btn-secondary w-full py-2">
            <span className="w-4 h-4 rounded-full border border-zinc-300 dark:border-zinc-600 text-[10px] font-semibold flex items-center justify-center">
              G
            </span>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-xs muted">
            <div className="h-px flex-1 bg-zinc-200 dark:bg-[#282d37]" />
            <span>or</span>
            <div className="h-px flex-1 bg-zinc-200 dark:bg-[#282d37]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="label">Full name</label>
                <input
                  required
                  className="input"
                  placeholder="Alex Morgan"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
            )}

            <div>
              <label className="label">Email</label>
              <input
                required
                type="email"
                className="input"
                placeholder="name@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div>
              <label className="label">Password</label>
              <input
                required
                type="password"
                className="input"
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            <button type="submit" disabled={busy} className="btn-primary w-full py-2">
              {busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <div className="pt-3 border-t border-zinc-100 dark:border-[#242832] flex items-center justify-between text-xs muted">
            <span>Demo accounts:</span>
            <div className="space-x-3">
              <button
                type="button"
                onClick={() => fillDemo('demo@ledgerflow.app', 'Demo@1234')}
                className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                User
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@ledgerflow.app', 'Admin@1234')}
                className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                Admin
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-xs muted">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="text-zinc-900 dark:text-zinc-100 font-medium hover:underline"
          >
            {mode === 'login' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}
