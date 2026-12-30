import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const { profile, loading } = useAuth();
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errorDesc = params.get('error_description') || params.get('error');
    if (errorDesc) {
      setErrMsg(errorDesc);
      return;
    }

    if (!supabase) {
      navigate('/dashboard', { replace: true });
      return;
    }

    if (loading) return;

    if (profile) {
      navigate(profile.onboarding_completed ? '/dashboard' : '/onboarding', { replace: true });
    } else {
      const timer = window.setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1500);
      return () => window.clearTimeout(timer);
    }
  }, [loading, profile, navigate]);

  if (errMsg) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas p-6">
        <div className="max-w-md w-full rounded-2xl border border-border bg-surface p-6 text-center space-y-4">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto" />
          <h1 className="font-display font-semibold text-lg text-ink">Sign-in could not be completed</h1>
          <p className="text-xs text-ink-muted">{errMsg}</p>
          <button
            type="button"
            onClick={() => navigate('/auth/login', { replace: true })}
            className="h-9 px-4 rounded-btn bg-primary text-primary-foreground text-xs font-medium"
          >
            Back to Sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-canvas text-ink-muted gap-3">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <p className="text-sm">Completing secure sign-in…</p>
    </div>
  );
};
