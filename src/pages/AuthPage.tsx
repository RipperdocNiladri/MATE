import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const navigate = useNavigate();
  const { configured, signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [showForgot, setShowForgot] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setInfoMessage(null);

    if (!configured) {
      setFormError('Supabase authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.');
      return;
    }

    setBusy(true);
    try {
      if (showForgot) {
        await resetPassword(email.trim());
        setInfoMessage(`If an account exists for ${email.trim()}, a password reset link has been sent.`);
      } else if (mode === 'signup') {
        const res = await signUpWithEmail(email.trim(), password, name);
        if (res.needsVerification) {
          setInfoMessage('Check your email inbox to verify your account before signing in.');
        } else {
          navigate('/onboarding', { replace: true });
        }
      } else {
        await signInWithEmail(email.trim(), password);
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setFormError(null);
    if (!configured) {
      setFormError('Supabase Google OAuth is not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.');
      return;
    }
    setBusy(true);
    try {
      await signInWithGoogle('/auth/callback');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not start Google sign-in.');
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="h-16 px-5 border-b border-border flex items-center justify-between">
        <Link to="/">
          <BrandLogo />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-btn text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-subtle space-y-6">
          <div className="text-center space-y-1.5">
            <h1 className="font-display font-bold text-2xl text-ink">
              {showForgot
                ? 'Reset your password'
                : mode === 'signup'
                  ? 'Create your study space'
                  : 'Welcome back'}
            </h1>
            <p className="text-sm text-ink-muted">
              {showForgot
                ? 'Enter your email address to receive a password reset link.'
                : mode === 'signup'
                  ? 'Start organizing your lectures and documents privately.'
                  : 'Sign in to access your personal M.A.T.E. workspace.'}
            </p>
          </div>

          {!configured && (
            <div className="rounded-card border border-pastel-peach bg-pastel-peach-soft p-3 text-xs text-pastel-peach-ink">
              Backend auth credentials (<code className="font-mono">VITE_SUPABASE_URL</code>,{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>) are not configured in this environment. See{' '}
              <code className="font-mono">SETUP.md</code>.
            </div>
          )}

          {formError && (
            <div className="rounded-card border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {infoMessage && (
            <div className="rounded-card border border-pastel-sage bg-pastel-sage-soft p-3.5 text-xs text-pastel-sage-ink flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {!showForgot && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="w-full h-11 rounded-btn border border-border bg-surface hover:bg-surface-secondary text-sm font-medium text-ink inline-flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span className="h-4 w-4 rounded-full bg-pastel-sky-soft text-pastel-sky-ink font-bold text-[11px] inline-flex items-center justify-center">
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
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && !showForgot && (
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">Full name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1.5">Email address</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full h-10 pl-9 pr-3 rounded-btn border border-border bg-canvas text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            {!showForgot && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-ink-muted">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgot(true);
                        setFormError(null);
                        setInfoMessage(null);
                      }}
                      className="text-xs text-secondary hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {showForgot ? 'Send Reset Link' : mode === 'signup' ? 'Create Account' : 'Sign in'}
            </button>
          </form>

          <div className="text-center text-xs text-ink-muted space-y-2">
            {showForgot ? (
              <button
                type="button"
                onClick={() => {
                  setShowForgot(false);
                  setFormError(null);
                  setInfoMessage(null);
                }}
                className="text-secondary hover:underline"
              >
                Back to sign in
              </button>
            ) : mode === 'login' ? (
              <p>
                New to M.A.T.E.?{' '}
                <Link to="/signup" className="font-medium text-secondary hover:underline">
                  Create an account
                </Link>
              </p>
            ) : (
              <p>
                Already have an account?{' '}
                <Link to="/login" className="font-medium text-secondary hover:underline">
                  Sign in
                </Link>
              </p>
            )}
            <p className="pt-2 border-t border-border/70">
              By continuing, you agree to our{' '}
              <Link to="/terms" className="underline hover:text-ink">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="underline hover:text-ink">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
