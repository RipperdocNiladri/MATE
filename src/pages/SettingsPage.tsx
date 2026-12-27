import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Monitor, Moon, RefreshCw, ShieldCheck, Sun, Trash2, Youtube } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppShell } from '../components/AppShell';
import { FontSizeOption, ThemeMode } from '../types';

export const SettingsPage: React.FC = () => {
  const {
    user,
    settings,
    updateUser,
    updateSettings,
    setTheme,
    connectYouTube,
    disconnectYouTube,
    exportAllData,
    resetDemoData,
    showToast,
  } = useApp();

  const [displayName, setDisplayName] = useState(user.name);
  const [email, setEmail] = useState(user.email);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = displayName.trim() || 'Alex';
    updateUser({ name: clean, email: email.trim() || user.email, initials: clean.charAt(0).toUpperCase() });
    showToast('Profile updated', 'success');
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        <div>
          <h1 className="font-display font-bold text-[26px] md:text-[28px] text-ink">Profile & Settings</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Personalize your quiet study environment and manage connected services.
          </p>
        </div>

        {/* Account */}
        <section className="rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle space-y-4">
          <h2 className="font-display font-semibold text-base text-ink">Account</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-primary text-primary-foreground inline-flex items-center justify-center font-display font-bold text-xl">
                {user.initials}
              </div>
              <div className="text-xs text-ink-muted">
                <p className="text-sm font-medium text-ink">{user.name}</p>
                <p>{user.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Display name</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Email address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="h-9 px-4 rounded-btn bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover"
            >
              Save Changes
            </button>
          </form>
        </section>

        {/* YouTube Integration */}
        <section className="rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-base text-ink flex items-center gap-2">
                <Youtube className="h-4 w-4 text-secondary" />
                YouTube Integration
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Read-only simulation. Never exposes OAuth tokens or downloads videos.
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${
                user.youtubeConnected
                  ? 'bg-pastel-sage-soft text-pastel-sage-ink'
                  : 'bg-surface-secondary text-ink-muted'
              }`}
            >
              {user.youtubeConnected ? 'Connected' : 'Not connected'}
            </span>
          </div>

          <div className="rounded-card border border-border bg-surface-warm p-3.5 text-xs text-ink-muted flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>
              Permissions: read-only access to playlists and lecture titles. M.A.T.E. never posts comments, subscribes, or modifies your playlists.
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {user.youtubeConnected ? (
              <>
                <button
                  type="button"
                  onClick={() => showToast('YouTube library synced (simulated)', 'success')}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-btn border border-border bg-surface text-xs font-medium text-ink hover:bg-surface-secondary"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Sync Library
                </button>
                <button
                  type="button"
                  onClick={disconnectYouTube}
                  className="h-9 px-3.5 rounded-btn border border-border bg-surface text-xs font-medium text-ink-muted hover:text-red-600"
                >
                  Disconnect Account
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => connectYouTube()}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-btn bg-secondary text-secondary-foreground text-xs font-medium hover:bg-secondary-hover"
              >
                <Youtube className="h-3.5 w-3.5" />
                Connect YouTube
              </button>
            )}
          </div>
        </section>

        {/* Appearance */}
        <section className="rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle space-y-5">
          <h2 className="font-display font-semibold text-base text-ink">Appearance</h2>

          <div className="space-y-2">
            <label className="text-xs font-medium text-ink-muted">Theme</label>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  ['light', 'Light mode', Sun],
                  ['dark', 'Night mode', Moon],
                  ['system', 'System', Monitor],
                ] as [ThemeMode, string, typeof Sun][]
              ).map(([mode, label, Icon]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTheme(mode)}
                  className={`h-11 rounded-btn border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
                    settings.theme === mode
                      ? 'border-primary bg-pastel-sage-soft text-pastel-sage-ink'
                      : 'border-border bg-canvas text-ink-muted hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1.5">Font size</label>
              <select
                value={settings.fontSize}
                onChange={(e) => updateSettings({ fontSize: e.target.value as FontSizeOption })}
                className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-xs text-ink"
              >
                <option value="sm">Compact</option>
                <option value="md">Default</option>
                <option value="lg">Comfortable (Larger)</option>
              </select>
            </div>
            <label className="flex items-center justify-between pt-5 text-xs text-ink cursor-pointer">
              <span>Reduced motion</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.reducedMotion}
                onClick={() => updateSettings({ reducedMotion: !settings.reducedMotion })}
                className={`w-10 h-5 rounded-full p-0.5 transition-colors ${
                  settings.reducedMotion ? 'bg-primary' : 'bg-surface-secondary border border-border'
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-surface transition-transform ${
                    settings.reducedMotion ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </label>
          </div>
        </section>

        {/* Learning Preferences */}
        <section className="rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle space-y-4">
          <h2 className="font-display font-semibold text-base text-ink">Learning Preferences</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Default playback speed</label>
              <select
                value={user.defaultPlaybackSpeed}
                onChange={(e) => updateUser({ defaultPlaybackSpeed: Number(e.target.value) })}
                className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-xs text-ink"
              >
                {[0.75, 1, 1.25, 1.5, 2].map((s) => (
                  <option key={s} value={s}>
                    {s}x
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Default focus duration</label>
              <select
                value={user.defaultFocusMinutes}
                onChange={(e) => updateUser({ defaultFocusMinutes: Number(e.target.value) })}
                className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-xs text-ink"
              >
                {[15, 20, 25, 30, 45, 60].map((m) => (
                  <option key={m} value={m}>
                    {m} minutes
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Daily study goal</label>
              <select
                value={user.dailyGoalMinutes}
                onChange={(e) => updateUser({ dailyGoalMinutes: Number(e.target.value) })}
                className="w-full h-10 px-3 rounded-btn border border-border bg-canvas text-xs text-ink"
              >
                {[20, 30, 45, 60, 90].map((m) => (
                  <option key={m} value={m}>
                    {m} min / day
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2 border-t border-border/70 text-xs">
            <label className="flex items-center gap-2 cursor-pointer text-ink">
              <input
                type="checkbox"
                checked={user.autoplayNext}
                onChange={(e) => updateUser({ autoplayNext: e.target.checked })}
                className="accent-[#526F60]"
              />
              Autoplay next lecture (off by default)
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-ink">
              <input
                type="checkbox"
                checked={user.notificationsEnabled}
                onChange={(e) => updateUser({ notificationsEnabled: e.target.checked })}
                className="accent-[#526F60]"
              />
              Gentle study reminders
            </label>
          </div>
        </section>

        {/* Privacy & Data */}
        <section className="rounded-2xl border border-border bg-surface p-5 md:p-6 shadow-subtle space-y-4">
          <h2 className="font-display font-semibold text-base text-ink">Privacy & Data</h2>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={exportAllData}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-btn border border-border bg-surface text-xs font-medium text-ink hover:bg-surface-secondary"
            >
              <Download className="h-3.5 w-3.5" />
              Export Data (JSON)
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-btn border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/30 text-xs font-medium text-red-700 dark:text-red-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
          </div>
          <div className="flex items-center gap-4 text-xs text-ink-muted pt-1">
            <Link to="/privacy" className="hover:text-ink underline">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-ink underline">
              Terms of Service
            </Link>
            <Link to="/help" className="hover:text-ink underline">
              Help & Support
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
};
