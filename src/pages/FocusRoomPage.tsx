import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ThemeToggle } from '../components/ThemeToggle';
import { FocusModeKind } from '../types';
import { formatTime } from '../data/sampleData';

export const FocusRoomPage: React.FC = () => {
  const {
    subjects,
    focusTimer,
    setFocusMode,
    setFocusDurationMinutes,
    toggleFocusRunning,
    resetFocusTimer,
    setFocusSubject,
  } = useApp();

  const currentMin = Math.round(focusTimer.durationSec / 60);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="h-16 px-5 flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-btn border border-border bg-surface text-xs font-medium text-ink hover:bg-surface-secondary transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Exit Focus
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-5 pb-12">
        <div className="w-full max-w-md flex flex-col items-center text-center space-y-6">
          <img
            src="/images/headphones-books.png"
            alt="Quiet headphones and books"
            className="w-28 h-28 rounded-2xl object-cover border border-border bg-surface-warm"
          />

          {/* Mode Tabs */}
          <div className="inline-flex p-1 rounded-full border border-border bg-surface-secondary/70 gap-1">
            {(
              [
                ['focus', 'Focus'],
                ['short', 'Short Break'],
                ['long', 'Long Break'],
              ] as [FocusModeKind, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFocusMode(k)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  focusTimer.mode === k
                    ? 'bg-pastel-sage text-pastel-sage-ink'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Large Centered Timer */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label="Decrease duration by 5 minutes"
              disabled={focusTimer.running || currentMin <= 5}
              onClick={() => setFocusDurationMinutes(currentMin - 5)}
              className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-border bg-surface text-ink-muted hover:text-ink disabled:opacity-35"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="font-mono font-semibold text-6xl sm:text-7xl tracking-tight text-ink tabular-nums min-w-[210px]">
              {formatTime(focusTimer.remainingSec)}
            </div>
            <button
              type="button"
              aria-label="Increase duration by 5 minutes"
              disabled={focusTimer.running || currentMin >= 90}
              onClick={() => setFocusDurationMinutes(currentMin + 5)}
              className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-border bg-surface text-ink-muted hover:text-ink disabled:opacity-35"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Optional Subject Select */}
          <select
            aria-label="Select subject for this focus session"
            value={focusTimer.subjectId}
            onChange={(e) => setFocusSubject(e.target.value)}
            className="w-full max-w-xs h-10 px-3 rounded-btn border border-border bg-surface text-xs font-medium text-ink"
          >
            <option value="">No subject selected (Optional)</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} (Optional)
              </option>
            ))}
          </select>

          {/* Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleFocusRunning}
              className="h-11 px-8 rounded-btn bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition-colors"
            >
              {focusTimer.running ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              onClick={resetFocusTimer}
              className="h-11 px-6 rounded-btn border border-border bg-surface text-sm font-medium text-ink hover:bg-surface-secondary transition-colors"
            >
              Reset
            </button>
          </div>
        </div>
      </main>

      <footer className="py-5 text-center text-xs text-ink-muted">
        Quiet study room · No ticking sounds or distractions
      </footer>
    </div>
  );
};
