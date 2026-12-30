import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { PasswordInput } from '../../components/auth/PasswordInput';
import { PasswordStrength, evaluatePasswordStrength } from '../../components/auth/PasswordStrength';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { configured, signInWithGoogle, signUpWithEmail } = useAuth();

  const [fullName, setFullName] = useState('');
  const [institution, setInstitution] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!evaluatePasswordStrength(password).meetsMinimum) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptedPolicies) {
      setError('Please agree to the Terms of Service and Privacy Policy to continue.');
      return;
    }
    if (!configured) {
      setError('Authentication backend is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.');
      return;
    }

    setBusy(true);
    try {
      const res = await signUpWithEmail(email.trim(), password, fullName.trim(), institution.trim());
      if (res.needsVerification) {
        navigate(`/auth/verify-email?email=${encodeURIComponent(email.trim())}`, { replace: true });
      } else {
        navigate('/onboarding', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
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
      setError(err instanceof Error ? err.message : 'Could not start Google sign-in.');
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      footer="Encrypted account creation · Email verification required before workspace access."
    >
      <div className="space-y-5">
        <div className="text-center space-y-1.5">
          <h1 className="font-display font-bold text-[28px] leading-tight tracking-[-0.02em] text-ink">
            Create your account
          </h1>
          <p className="text-sm text-ink-muted">Start organizing your lectures without noise.</p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogle}
          className="w-full h-11 rounded-btn border border-border bg-surface hover:bg-surface-secondary text-sm font-medium text-ink inline-flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
        >
          <span className="h-4 w-4 rounded-full border border-ink/70 text-[10px] font-bold inline-flex items-center justify-center text-ink">
            G
          </span>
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

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-ink mb-1.5">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full h-11 px-3.5 rounded-btn border border-border bg-canvas text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="reg-institution" className="text-xs font-medium text-ink">
                Educational institution
              </label>
              <span className="text-[11px] text-ink-muted">Optional</span>
            </div>
            <input
              id="reg-institution"
              type="text"
              autoComplete="organization"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="University or school name"
              className="w-full h-11 px-3.5 rounded-btn border border-border bg-canvas text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-ink mb-1.5">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="w-full h-11 px-3.5 rounded-btn border border-border bg-canvas text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <PasswordInput
              id="reg-password"
              label="Password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
            <PasswordStrength password={password} />
          </div>

          <PasswordInput
            id="reg-confirm"
            label="Confirm password"
            required
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
          />

          <label className="flex items-start gap-2.5 text-xs text-ink-muted cursor-pointer pt-1">
            <button
              type="button"
              role="checkbox"
              aria-checked={acceptedPolicies}
              onClick={() => setAcceptedPolicies((v) => !v)}
              className={`mt-0.5 h-4 w-4 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors ${
                acceptedPolicies
                  ? 'bg-primary border-primary text-primary-foreground'
                  : 'border-border bg-canvas'
              }`}
            >
              {acceptedPolicies && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
            </button>
            <span>
              I agree to the{' '}
              <Link to="/terms" className="underline text-ink hover:text-primary">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="underline text-ink hover:text-primary">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 mt-1"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Continue to Verification
          </button>
        </form>

        <p className="text-center text-xs text-ink-muted">
          Already have an account?{' '}
          <Link to="/auth/login" className="font-medium text-ink hover:text-primary transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};
