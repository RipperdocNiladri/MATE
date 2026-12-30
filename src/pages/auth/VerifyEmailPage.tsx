import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, MailCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { maskEmail } from '../../lib/authUtils';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SEC = 45;

export const VerifyEmailPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { configured, user, verifyEmailOtp, resendVerificationOtp } = useAuth();

  const initialEmail = searchParams.get('email') || user?.email || '';
  const [email, setEmail] = useState(initialEmail);
  const [editingEmail, setEditingEmail] = useState(!initialEmail);
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SEC);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const handleChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      setDigits((prev) => prev.map((d, i) => (i === index ? '' : d)));
      return;
    }
    const next = [...digits];
    next[index] = clean[clean.length - 1];
    setDigits(next);
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next = Array(OTP_LENGTH).fill('');
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setDigits(next);
    inputRefs.current[Math.min(OTP_LENGTH - 1, pasted.length - 1)]?.focus();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = digits.join('');
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (code.length !== OTP_LENGTH) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }
    if (!configured) {
      setError('Authentication backend is not configured.');
      return;
    }

    setBusy(true);
    try {
      await verifyEmailOtp(email.trim(), code);
      setVerified(true);
      window.setTimeout(() => navigate('/onboarding', { replace: true }), 1200);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'This verification code is invalid or expired. Please request a new one.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !email.trim()) return;
    setError(null);
    try {
      await resendVerificationOtp(email.trim());
      setCooldown(RESEND_COOLDOWN_SEC);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend verification code.');
    }
  };

  return (
    <AuthLayout
      footer={
        <>
          Codes expire after 10 minutes ·{' '}
          <Link to="/auth/login" className="underline hover:text-ink">
            Return to sign in
          </Link>
        </>
      }
    >
      <div className="space-y-6 text-center">
        <span className="h-12 w-12 mx-auto rounded-2xl bg-pastel-sky-soft text-pastel-sky-ink inline-flex items-center justify-center">
          {verified ? <CheckCircle2 className="h-6 w-6 text-primary" /> : <MailCheck className="h-6 w-6" />}
        </span>

        <div className="space-y-1.5">
          <h1 className="font-display font-bold text-[26px] tracking-[-0.02em] text-ink">
            {verified ? 'Email verified!' : 'Verify your email'}
          </h1>
          {!verified && (
            <div className="text-sm text-ink-muted space-y-1">
              <p>We sent a 6-digit verification code to</p>
              {editingEmail ? (
                <div className="flex items-center justify-center gap-2 pt-1">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="h-9 px-3 rounded-btn border border-border bg-canvas text-xs text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setEditingEmail(false)}
                    className="text-xs font-medium text-secondary hover:underline"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <p className="text-xs">
                  <strong className="text-ink font-semibold">{maskEmail(email)}</strong>{' '}
                  <button
                    type="button"
                    onClick={() => setEditingEmail(true)}
                    className="text-secondary hover:underline ml-1"
                  >
                    Change email address
                  </button>
                </p>
              )}
            </div>
          )}
        </div>

        {verified ? (
          <p className="text-sm text-ink-muted">Opening your personal study workspace…</p>
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="rounded-card border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2 text-left"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-ink">Six-digit verification code</label>
                <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                  {digits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      aria-label={`Digit ${idx + 1}`}
                      value={digit}
                      onChange={(e) => handleChange(idx, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(idx, e)}
                      onPaste={idx === 0 ? handlePaste : undefined}
                      className="h-12 w-full rounded-btn border border-border bg-canvas text-center font-mono text-lg font-semibold text-ink focus:border-primary focus:outline-none transition-colors"
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Verify email
              </button>
            </form>

            <div className="pt-4 border-t border-border text-xs text-ink-muted space-y-1">
              <p>Didn’t receive the code?</p>
              <button
                type="button"
                disabled={cooldown > 0}
                onClick={handleResend}
                className="font-medium text-secondary hover:underline disabled:text-ink-muted disabled:no-underline tabular-nums"
              >
                Resend verification code{' '}
                {cooldown > 0 && (
                  <span className="font-mono">
                    00:{String(cooldown).padStart(2, '0')}
                  </span>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </AuthLayout>
  );
};
