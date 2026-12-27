import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const navigate = useNavigate();
  const { signIn, showToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('alex.chen@university.edu');
  const [password, setPassword] = useState('••••••••');
  const [forgotSent, setForgotSent] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (showForgot) {
      setForgotSent(true);
      showToast('Password reset link simulated (demo)', 'info');
      return;
    }
    const derivedName = mode === 'signup' ? name || email.split('@')[0] : 'Alex';
    signIn(derivedName, email);
    navigate(mode === 'signup' ? '/onboarding' : '/dashboard');
  };

  const handleGoogle = () => {
    signIn('Alex', 'alex.chen@university.edu');
    navigate('/onboarding');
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
                ? 'Enter your email and we will simulate sending a reset link.'
                : mode === 'signup'
                  ? 'Start organizing your YouTube lectures calmly.'
                  : 'Sign in to continue your quiet learning routine.'}
            </p>
          </div>

          {!showForgot && (
            <>
              <button
                type="button"
                onClick={handleGoogle}
                className="w-full h-11 rounded-btn border border-border bg-surface hover:bg-surface-secondary text-sm font-medium text-ink inline-flex items-center justify-center gap-2.5 transition-colors"
              >
                <span className="h-4 w-4 rounded-full bg-pastel-sky-soft text-pastel-sky-ink font-bold text-[11px] inline-flex items-center justify-center">
                  G
                </span>
                Continue with Google
              </button>

              <div className="relative flex items-center">
                <div className="flex-1 border-t border-border" />
                <span className="px-3 text-xs text-ink-muted">or with email</span>
                <div className="flex-1 border-t border-border" />
              </div>
            </>
          )}

          {forgotSent ? (
            <div className="rounded-card border border-pastel-sage bg-pastel-sage-soft p-4 text-sm text-pastel-sage-ink flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Reset instructions sent</p>
                <p className="text-xs mt-0.5 opacity-90">
                  Simulated reset email prepared for {email}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgot(false);
                    setForgotSent(false);
                  }}
                  className="mt-2 text-xs font-semibold underline"
                >
                  Return to sign in
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && !showForgot && (
                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1.5">Display name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Chen"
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
                        onClick={() => setShowForgot(true)}
                        className="text-xs text-secondary hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-sm text-ink focus:border-primary focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors"
              >
                {showForgot
                  ? 'Send Reset Link'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Sign in'}
              </button>
            </form>
          )}

          <div className="text-center text-xs text-ink-muted space-y-2">
            {showForgot ? (
              <button
                type="button"
                onClick={() => setShowForgot(false)}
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
