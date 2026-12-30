import React from 'react';

export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  meetsMinimum: boolean;
} {
  if (!password) return { score: 0, label: 'Min. 8 chars', meetsMinimum: false };
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const clamped = Math.min(4, Math.max(1, score)) as 1 | 2 | 3 | 4;
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  return {
    score: clamped,
    label: labels[clamped],
    meetsMinimum: password.length >= 8,
  };
}

export const PasswordStrength: React.FC<{ password: string; showHint?: boolean }> = ({
  password,
  showHint = true,
}) => {
  const { score, label } = evaluatePasswordStrength(password);

  return (
    <div className="space-y-1.5 pt-1.5">
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((seg) => (
          <div
            key={seg}
            className={`h-1 rounded-full transition-colors ${
              seg <= score
                ? score <= 1
                  ? 'bg-red-400'
                  : score === 2
                    ? 'bg-pastel-sage'
                    : 'bg-primary'
                : 'bg-surface-secondary'
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-[11px] text-ink-muted">
        <span>Password strength: {password ? label : '—'}</span>
        {showHint && <span>Min. 8 chars</span>}
      </div>
    </div>
  );
};
