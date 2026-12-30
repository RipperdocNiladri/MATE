import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { PasswordInput } from '../../components/auth/PasswordInput';
import { sanitizeRedirectPath } from '../../lib/authUtils';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { configured, signInWithGoogle, signInWithEmail } = useAuth();

  const intended = sanitizeRedirectPath(
    (location.state as { from?: string } | null)?.from ??
      new URLSearchParams(location.search).get('next')
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!configured) {
      setError('Authentication backend is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.');
      return;
    }
    setBusy(true);
    try {
      await signInWithEmail(email.trim(), password);
      navigate(intended, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      if (msg.toLowerCase().includes('email not confirmed')) {
        navigate(`/auth/verify-email?email=${encodeURIComponent(email.trim())}`, { replace: true });
        return;
      }
      setError('Invalid email or password. Please check your credentials and try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    if (!configured) {
      setError('Google sign-in requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.');
      return;
    }
    setBusy(true);
    try {
      await signInWithGoogle('/auth/callback');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start Google authentication.');
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="font-display font-bold text-[28px] leading-tight tracking-[-0.02em] text-ink">
            Welcome back
          </h1>
          <p className="text-sm text-ink-muted">Return to your quiet study room.</p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogle}
          className="w-full h-11 rounded-btn border border-border bg-surface hover:bg-surface-secondary text-sm font-medium text-ink inline-flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <span className="h-4 w-4 rounded-full border border-ink/70 text-[10px] font-bold inline-flex items-center justify-center text-ink">
              G
            </span>
          )}
          Continue with Google
        </button>

        <div className="relative flex items-center">
          <div className="flex-1 border-t border-border" />
          <span className="px-3 text-xs text-ink-muted">or with email</span>
          <div className="flex-1 border-t border-border" />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-card border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-ink mb-1.5">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="w-full h-11 px-3.5 rounded-btn border border-border bg-canvas text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none transition-colors"
            />
          </div>

          <PasswordInput
            id="login-password"
            label="Password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            rightSlot={
              <Link
                to="/auth/forgot-password"
                className="text-xs font-medium text-secondary hover:underline"
              >
                Forgot password?
              </Link>
            }
          />

          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-xs text-ink-muted cursor-pointer select-none">
              <button
                type="button"
                role="checkbox"
                aria-checked={rememberMe}
                onClick={() => setRememberMe((v) => !v)}
                className={`h-4 w-4 rounded border inline-flex items-center justify-center transition-colors ${
                  rememberMe
                    ? 'bg-primary border-primary text-primary-foreground'
                    : 'border-border bg-canvas'
                }`}
              >
                {rememberMe && <Check className="h-3 w-3" strokeWidth={3} />}
              </button>
              Remember me
            </label>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign in
          </button>
        </form>

        <p className="text-center text-xs text-ink-muted">
          New to M.A.T.E.?{' '}
          <Link to="/auth/register" className="font-medium text-ink hover:text-primary transition-colors">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};
