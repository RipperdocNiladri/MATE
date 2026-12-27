import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { POMODORO_TIERS, useReader } from '../../context/ReaderContext';
import { PomodoroTierId } from '../../types/reader';
import { formatTime } from '../../data/sampleData';

interface PomodoroWidgetProps {
  documentId?: string;
}

export const PomodoroWidget: React.FC<PomodoroWidgetProps> = ({ documentId }) => {
  const {
    pomodoro,
    readerSettings,
    updateReaderSettings,
    selectPomodoroTier,
    startPomodoro,
    pausePomodoro,
    resetPomodoro,
    skipPomodoroBreak,
    endPomodoroSession,
    getPomodoroRemainingSec,
    breakPromptOpen,
    dismissBreakPrompt,
    startBreakFromPrompt,
  } = useReader();

  const [open, setOpen] = useState(false);
  const [remSec, setRemSec] = useState(getPomodoroRemainingSec());
  const [customStudy, setCustomStudy] = useState(35);
  const [customBreak, setCustomBreak] = useState(7);

  useEffect(() => {
    setRemSec(getPomodoroRemainingSec());
    const id = window.setInterval(() => setRemSec(getPomodoroRemainingSec()), 500);
    return () => window.clearInterval(id);
  }, [getPomodoroRemainingSec, pomodoro]);

  const progress = Math.max(0, Math.min(1, 1 - remSec / Math.max(1, pomodoro.durationSec)));
  const circumference = 2 * Math.PI * 10;
  const strokeDashoffset = circumference * (1 - progress);

  const toggleNotifications = async () => {
    if (!readerSettings.pomodoroNotifications && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => {});
    }
    updateReaderSettings({ pomodoroNotifications: !readerSettings.pomodoroNotifications });
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        title="Pomodoro focus timer (T)"
        aria-label="Open Pomodoro timer"
        className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-btn border text-xs font-mono font-medium tabular-nums transition-colors ${
          pomodoro.running
            ? pomodoro.phase === 'break'
              ? 'border-pastel-sage bg-pastel-sage-soft text-pastel-sage-ink'
              : 'border-pastel-peach bg-pastel-peach-soft text-pastel-peach-ink'
            : 'border-border bg-surface text-ink hover:bg-surface-secondary'
        }`}
      >
        <svg className="h-5 w-5 -rotate-90 shrink-0" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
          <circle
            cx="12"
            cy="12"
            r="10"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <span>{formatTime(remSec)}</span>
      </button>

      {/* Gentle Break Prompt */}
      {breakPromptOpen && !open && (
        <div className="absolute right-0 top-10 w-64 rounded-card border border-pastel-sage bg-surface shadow-popover p-3.5 z-50 space-y-2.5">
          <p className="text-xs font-semibold text-ink">
            {pomodoro.completedSessions % 4 === 0 ? 'Four sessions done — long break?' : 'Study session complete'}
          </p>
          <p className="text-[11px] text-ink-muted">
            Step back, stretch, and hydrate for {Math.round(pomodoro.durationSec / 60)} minutes.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={startBreakFromPrompt}
              className="flex-1 h-8 rounded-btn bg-primary text-primary-foreground text-xs font-medium"
            >
              Start Break
            </button>
            <button
              type="button"
              onClick={dismissBreakPrompt}
              className="h-8 px-3 rounded-btn border border-border text-xs text-ink-muted hover:text-ink"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Timer Popover */}
      {open && (
        <div className="absolute right-0 top-10 w-72 rounded-2xl border border-border bg-surface shadow-popover p-4 z-50 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-display font-semibold text-sm text-ink">
                {pomodoro.phase === 'break' ? 'Break Time' : 'Focus Timer'}
              </p>
              <p className="text-[11px] text-ink-muted">
                {pomodoro.completedSessions} completed · {pomodoro.studyMinutes}m / {pomodoro.breakMinutes}m
              </p>
            </div>
            <span className="font-mono font-semibold text-lg tabular-nums text-ink">
              {formatTime(remSec)}
            </span>
          </div>

          {/* Primary Controls */}
          <div className="flex items-center gap-1.5">
            {pomodoro.running ? (
              <button
                type="button"
                onClick={pausePomodoro}
                className="flex-1 h-9 rounded-btn bg-pastel-peach text-pastel-peach-ink text-xs font-medium inline-flex items-center justify-center gap-1.5"
              >
                <Pause className="h-3.5 w-3.5" /> Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startPomodoro(documentId)}
                className="flex-1 h-9 rounded-btn bg-primary text-primary-foreground text-xs font-medium inline-flex items-center justify-center gap-1.5"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {remSec < pomodoro.durationSec ? 'Resume' : 'Start'}
              </button>
            )}
            <button
              type="button"
              onClick={resetPomodoro}
              title="Reset"
              className="h-9 w-9 rounded-btn border border-border text-ink-muted hover:text-ink inline-flex items-center justify-center"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            {pomodoro.phase === 'break' && (
              <button
                type="button"
                onClick={skipPomodoroBreak}
                title="Skip break"
                className="h-9 w-9 rounded-btn border border-border text-ink-muted hover:text-ink inline-flex items-center justify-center"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={endPomodoroSession}
              title="End session"
              className="h-9 w-9 rounded-btn border border-border text-ink-muted hover:text-red-600 inline-flex items-center justify-center"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 4 Preset Tiers */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">Study Tiers</p>
            <div className="grid grid-cols-2 gap-1.5">
              {(['quick', 'classic', 'deep', 'extended'] as Exclude<PomodoroTierId, 'custom'>[]).map((tierId) => {
                const t = POMODORO_TIERS[tierId];
                const active = pomodoro.tier === tierId;
                return (
                  <button
                    key={tierId}
                    type="button"
                    onClick={() => selectPomodoroTier(tierId)}
                    className={`px-2.5 py-2 rounded-btn border text-left transition-colors ${
                      active
                        ? 'border-pastel-peach bg-pastel-peach-soft text-pastel-peach-ink'
                        : 'border-border bg-canvas text-ink-muted hover:text-ink'
                    }`}
                  >
                    <p className="text-[11px] font-semibold truncate">{t.label}</p>
                    <p className="text-[10px] font-mono opacity-80">
                      {t.studyMin}m · {t.breakMin}m brk
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Timer */}
          <div className="flex items-center gap-2 pt-1 border-t border-border/70">
            <input
              type="number"
              min={1}
              max={180}
              value={customStudy}
              onChange={(e) => setCustomStudy(Number(e.target.value))}
              aria-label="Custom study minutes"
              className="w-14 h-8 px-2 rounded-btn border border-border bg-canvas text-xs font-mono text-ink"
            />
            <span className="text-[10px] text-ink-muted">/</span>
            <input
              type="number"
              min={1}
              max={60}
              value={customBreak}
              onChange={(e) => setCustomBreak(Number(e.target.value))}
              aria-label="Custom break minutes"
              className="w-14 h-8 px-2 rounded-btn border border-border bg-canvas text-xs font-mono text-ink"
            />
            <button
              type="button"
              onClick={() => selectPomodoroTier('custom', customStudy, customBreak)}
              className="ml-auto h-8 px-2.5 rounded-btn border border-border bg-surface text-[11px] font-medium text-ink hover:bg-surface-secondary"
            >
              Apply
            </button>
          </div>

          {/* Toggles */}
          <div className="flex items-center justify-between pt-2 border-t border-border/70 text-[11px] text-ink-muted">
            <button
              type="button"
              onClick={() => updateReaderSettings({ pomodoroSound: !readerSettings.pomodoroSound })}
              className="inline-flex items-center gap-1 hover:text-ink"
            >
              {readerSettings.pomodoroSound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              Sound
            </button>
            <button
              type="button"
              onClick={toggleNotifications}
              className="inline-flex items-center gap-1 hover:text-ink"
            >
              {readerSettings.pomodoroNotifications ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
              Alerts
            </button>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={readerSettings.pomodoroAutoBreak}
                onChange={(e) => updateReaderSettings({ pomodoroAutoBreak: e.target.checked })}
                className="accent-[#526F60]"
              />
              Auto-brk
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
