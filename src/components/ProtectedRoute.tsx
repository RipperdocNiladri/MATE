import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Protects private application routes when Supabase Auth is configured.
 * Never flashes another user's workspace while authenticating or switching accounts.
 */
export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { configured, loading, user } = useAuth();
  const location = useLocation();

  if (!configured) {
    // Graceful local-preview mode when backend env vars aren't configured yet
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
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
};
