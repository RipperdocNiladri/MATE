import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, History, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AuthLayout } from '../../components/auth/AuthLayout';

export const ForgotPasswordPage: React.FC = () => {
  const { configured, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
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
      await resetPassword(email.trim());
      setSent(true);
    } catch {
      // Generic message prevents account enumeration
      setSent(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout footer="Reset links expire after 15 minutes for your account security.">
      <div className="space-y-6">
        <span className="h-12 w-12 rounded-2xl bg-pastel-lavender-soft text-pastel-lavender-ink inline-flex items-center justify-center">
          <History className="h-6 w-6" />
        </span>

        <div className="space-y-1.5">
          <h1 className="font-display font-bold text-[26px] tracking-[-0.02em] text-ink">
            Forgot password
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Enter your registered email address and we’ll send you a quiet link to reset your password.
          </p>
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

        {sent ? (
          <div className="space-y-4">
            <div className="rounded-card border border-pastel-sage bg-pastel-sage-soft p-4 text-xs text-pastel-sage-ink flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Check your inbox</p>
                <p className="mt-0.5 opacity-90">
                  If an account exists for <strong>{email}</strong>, a password recovery link has been sent.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="w-full h-11 rounded-btn border border-border bg-surface text-sm font-medium text-ink hover:bg-surface-secondary transition-colors"
            >
              Resend link
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-medium text-ink mb-1.5">
                Registered email address
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full h-11 px-3.5 rounded-btn border border-border bg-canvas text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Send password reset link
            </button>
          </form>
        )}

        <Link
          to="/auth/login"
          className="w-full h-11 rounded-btn border border-border bg-surface text-sm font-medium text-ink hover:bg-surface-secondary transition-colors inline-flex items-center justify-center"
        >
          Back to sign in
        </Link>
      </div>
    </AuthLayout>
  );
};
