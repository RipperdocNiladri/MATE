export function sanitizeRedirectPath(raw: string | null | undefined, fallback = '/dashboard'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  // Only allow single-slash relative internal paths (blocks //evil.com, http://, javascript:)
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('://')) {
    return fallback;
  }
  if (trimmed.startsWith('/auth/')) return fallback;
  return trimmed;
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] ?? '*'}*@${domain}`;
  return `${local[0]}${'•'.repeat(Math.min(5, local.length - 2))}${local[local.length - 1]}@${domain}`;
}
