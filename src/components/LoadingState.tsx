import React from 'react';

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Preparing your study space…' }) => (
  <div className="max-w-4xl mx-auto p-6 space-y-6 animate-pulse" aria-busy="true">
    <div className="h-8 w-56 rounded-lg bg-surface-secondary" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="md:col-span-2 h-44 rounded-2xl bg-surface-secondary border border-border" />
      <div className="h-44 rounded-2xl bg-surface-secondary border border-border" />
    </div>
    <div className="h-56 rounded-2xl bg-surface-secondary border border-border" />
    <p className="text-center text-xs text-ink-muted">{label}</p>
  </div>
);
