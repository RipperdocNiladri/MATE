import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Protects private application routes when Supabase Auth is configured.
 * Blocks unauthenticated users (redirect -> /auth/login) and unverified email accounts
 * (redirect -> /auth/verify-email). Never flashes another user's workspace.
 */
export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { configured, loading, user } = useAuth();
  const location = useLocation();

  if (!configured) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-canvas text-ink-muted gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <p className="text-xs">Loading your study space…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth/login" state={{ from: location.pathname }} replace />;
  }

  // Enforce verified email before granting access to study workspace
  if (!user.email_confirmed_at && user.app_metadata?.provider === 'email') {
    return <Navigate to={`/auth/verify-email?email=${encodeURIComponent(user.email ?? '')}`} replace />;
  }

  return <>{children}</>;
};
