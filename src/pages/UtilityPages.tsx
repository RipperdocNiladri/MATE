import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Compass, HelpCircle, WifiOff } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';

const UtilityLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen flex flex-col bg-canvas text-ink">
    <header className="h-16 px-5 border-b border-border flex items-center justify-between">
      <Link to="/">
        <BrandLogo />
      </Link>
      <div className="flex items-center gap-2">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-btn text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Dashboard
        </Link>
        <ThemeToggle />
      </div>
    </header>
    <main className="flex-1 flex flex-col justify-center px-5 py-12">{children}</main>
    <footer className="border-t border-border py-5 text-center text-xs text-ink-muted">
      M.A.T.E. — Less noise. More knowledge.
    </footer>
  </div>
);

export const NotFoundPage: React.FC = () => (
  <UtilityLayout>
    <div className="max-w-md mx-auto text-center space-y-4">
      <span className="h-12 w-12 mx-auto rounded-2xl bg-pastel-sky-soft text-pastel-sky-ink inline-flex items-center justify-center">
        <Compass className="h-6 w-6" />
      </span>
      <h1 className="font-display font-bold text-3xl text-ink">Page not found</h1>
      <p className="text-sm text-ink-muted">
        This page doesn’t exist in your study space. Let’s get you back to a quieter corner.
      </p>
      <div className="flex justify-center gap-2.5 pt-2">
        <Link to="/dashboard" className="h-10 px-5 rounded-btn bg-primary text-primary-foreground text-sm font-medium inline-flex items-center">
          Open Dashboard
        </Link>
        <Link to="/" className="h-10 px-5 rounded-btn border border-border bg-surface text-sm font-medium inline-flex items-center">
          Home
        </Link>
      </div>
    </div>
  </UtilityLayout>
);

export const OfflinePage: React.FC = () => (
  <UtilityLayout>
    <div className="max-w-md mx-auto text-center space-y-4">
      <span className="h-12 w-12 mx-auto rounded-2xl bg-pastel-peach-soft text-pastel-peach-ink inline-flex items-center justify-center">
        <WifiOff className="h-6 w-6" />
      </span>
      <h1 className="font-display font-bold text-2xl text-ink">You’re currently offline</h1>
      <p className="text-sm text-ink-muted">
        Your saved notes and study planner remain accessible locally. Reconnect to stream YouTube lectures.
      </p>
      <Link to="/notes" className="inline-flex h-10 px-5 items-center rounded-btn bg-primary text-primary-foreground text-sm font-medium">
        Open Saved Notes
      </Link>
    </div>
  </UtilityLayout>
);

export const ImportErrorPage: React.FC = () => (
  <UtilityLayout>
    <div className="max-w-md mx-auto text-center space-y-4">
      <span className="h-12 w-12 mx-auto rounded-2xl bg-pastel-lavender-soft text-pastel-lavender-ink inline-flex items-center justify-center">
        <AlertCircle className="h-6 w-6" />
      </span>
      <h1 className="font-display font-bold text-2xl text-ink">Unable to import link</h1>
      <p className="text-sm text-ink-muted">
        The YouTube video or playlist may be private, deleted, or unavailable for embedding. Try another public URL.
      </p>
      <Link to="/" className="inline-flex h-10 px-5 items-center rounded-btn bg-primary text-primary-foreground text-sm font-medium">
        Try Another Link
      </Link>
    </div>
  </UtilityLayout>
);

export const HelpSupportPage: React.FC = () => (
  <UtilityLayout>
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <span className="h-10 w-10 rounded-xl bg-pastel-sage-soft text-pastel-sage-ink inline-flex items-center justify-center">
          <HelpCircle className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-display font-bold text-2xl text-ink">Help & Support</h1>
          <p className="text-sm text-ink-muted">Answers for a calm, smooth study experience.</p>
        </div>
      </div>

      <div className="space-y-3">
        {[
          {
            q: 'How do I import a YouTube playlist?',
            a: 'Paste any public youtube.com/playlist?list= link on the Home page or use the Quick Import button inside the dashboard.',
          },
          {
            q: 'Are YouTube videos downloaded locally?',
            a: 'No. M.A.T.E. respects YouTube API policies. Videos play via standard YouTube embeds without stripping required branding or bypassing ads.',
          },
          {
            q: 'Which features are simulated in this MVP?',
            a: 'Google OAuth, YouTube Data API syncing, metadata previews, and AI Tutor / Quiz generation are simulated locally with realistic sample data so you can explore every workflow immediately.',
          },
        ].map((item) => (
          <div key={item.q} className="rounded-2xl border border-border bg-surface p-5 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">{item.q}</h2>
            <p className="text-sm text-ink-muted leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  </UtilityLayout>
);

export const LegalPage: React.FC<{ kind: 'privacy' | 'terms' }> = ({ kind }) => (
  <UtilityLayout>
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="font-display font-bold text-2xl text-ink">
        {kind === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
      </h1>
      <div className="rounded-2xl border border-border bg-surface p-6 space-y-4 text-sm text-ink-muted leading-relaxed">
        {kind === 'privacy' ? (
          <>
            <p>
              M.A.T.E. is designed around minimal data collection. In this MVP prototype, all playlists, notes, focus sessions, and preferences are stored locally in your browser via <code className="font-mono text-xs text-ink">localStorage</code>.
            </p>
            <p>
              When connected to a live backend in production, Google OAuth 2.0 tokens and YouTube Data API v3 access would remain strictly read-only and never be shared with third-party advertisers.
            </p>
            <p>You can export or permanently reset your local data anytime from Profile & Settings.</p>
          </>
        ) : (
          <>
            <p>
              By using M.A.T.E., you agree to use imported YouTube lectures responsibly and in compliance with YouTube’s Terms of Service.
            </p>
            <p>
              M.A.T.E. does not download videos, obscure required YouTube branding, bypass advertisements, or redistribute copyrighted educational content.
            </p>
            <p>All AI Tutor and Quiz outputs in this prototype are simulated examples for educational demonstration.</p>
          </>
        )}
      </div>
    </div>
  </UtilityLayout>
);
