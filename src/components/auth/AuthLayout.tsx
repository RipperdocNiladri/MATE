import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { ThemeToggle } from '../ThemeToggle';

interface AuthLayoutProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Shared layout matching the Stitch M.A.T.E. authentication pages:
 * Minimal top bar (BrandLogo + Back to homepage + ThemeToggle), centered white card,
 * calm single-line security footer.
 */
export const AuthLayout: React.FC<AuthLayoutProps> = ({ children, footer }) => {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="w-full h-16 px-5 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-4 min-w-0">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to homepage
          </Link>
        </div>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-[440px] rounded-2xl border border-border bg-surface p-7 sm:p-8 shadow-subtle">
          {children}
        </div>
      </main>

      <footer className="py-5 px-4 text-center text-xs text-ink-muted">
        {footer ?? (
          <>
            Protected session ·{' '}
            <Link to="/terms" className="underline hover:text-ink">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="underline hover:text-ink">
              Privacy Policy
            </Link>
            .
          </>
        )}
      </footer>
    </div>
  );
};
