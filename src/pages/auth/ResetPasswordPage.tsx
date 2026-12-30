import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { PasswordInput } from '../../components/auth/PasswordInput';
import { PasswordStrength, evaluatePasswordStrength } from '../../components/auth/PasswordStrength';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { configured, session, updatePassword } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!evaluatePasswordStrength(password).meetsMinimum) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!configured || !session) {
      setError('Your password reset link is invalid or has expired. Please request a new one.');
      return;
    }

    setBusy(true);
    try {
      await updatePassword(password);
      setDone(true);
      window.setTimeout(() => navigate('/auth/login', { replace: true }), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout footer="Active sessions on other devices will be signed out after resetting your password.">
      <div className="space-y-6">
        <span className="h-12 w-12 rounded-2xl bg-pastel-peach-soft text-pastel-peach-ink inline-flex items-center justify-center">
          <KeyRound className="h-6 w-6" />
        </span>

        <div className="space-y-1.5">
          <h1 className="font-display font-bold text-[26px] tracking-[-0.02em] text-ink">
            Reset password
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Choose a strong new password to secure your study space.
          </p>
        </div>

        {done ? (
          <div className="rounded-card border border-pastel-sage bg-pastel-sage-soft p-4 text-xs text-pastel-sage-ink flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Password updated</p>
              <p className="mt-0.5 opacity-90">Redirecting you to sign in…</p>
            </div>
          </div>
        ) : (
          <>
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
                <PasswordInput
                  id="new-password"
                  label="New password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                />
                <PasswordStrength password={password} showHint={false} />
              </div>

              <PasswordInput
                id="confirm-new-password"
                label="Confirm new password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
              />

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Reset password
              </button>
            </form>
          </>
        )}

        <Link
          to="/auth/login"
          className="w-full h-11 rounded-btn border border-border bg-surface text-sm font-medium text-ink hover:bg-surface-secondary transition-colors inline-flex items-center justify-center"
        >
          Return to sign in
        </Link>
      </div>
    </AuthLayout>
  );
};
