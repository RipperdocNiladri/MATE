import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface UserProfileRecord {
  id: string;
  email: string;
  full_name: string | null;
  display_name: string;
  avatar_url: string | null;
  educational_institution?: string | null;
  timezone: string;
  daily_study_goal_minutes: number;
  onboarding_completed: boolean;
  last_active_at: string;
  created_at: string;
}

export const CURRENT_TERMS_VERSION = '2026-12-30';
export const CURRENT_PRIVACY_VERSION = '2026-12-30';

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: UserProfileRecord | null;
  error: string | null;
  signInWithGoogle: (redirectPath?: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName: string,
    educationalInstitution?: string
  ) => Promise<{ needsVerification: boolean }>;
  verifyEmailOtp: (email: string, token: string) => Promise<void>;
  resendVerificationOtp: (email: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (partial: Partial<UserProfileRecord>) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function clearUserScopedCache() {
  try {
    localStorage.removeItem('mate_app_state_v1');
    localStorage.removeItem('mate_reader_state_v1');
    sessionStorage.clear();
  } catch {
    // ignore storage errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const configured = isSupabaseConfigured();
  const [loading, setLoading] = useState<boolean>(configured);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async (authUser: User) => {
    if (!supabase) return;
    const { data, error: pErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (pErr) {
      setError(pErr.message);
      return;
    }

    if (data) {
      setProfile(data as UserProfileRecord);
      return;
    }

    // Fallback: create profile once if trigger wasn't run
    const fallbackName =
      (authUser.user_metadata?.full_name as string) ||
      (authUser.user_metadata?.name as string) ||
      authUser.email?.split('@')[0] ||
      'Student';
    const { data: created } = await supabase
      .from('profiles')
      .insert({
        id: authUser.id,
        email: authUser.email ?? '',
        full_name: fallbackName,
        display_name: fallbackName,
        avatar_url: (authUser.user_metadata?.avatar_url as string) ?? (authUser.user_metadata?.picture as string) ?? null,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      })
      .select('*')
      .maybeSingle();

    if (created) setProfile(created as UserProfileRecord);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        await loadProfile(data.session.user);
      }
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT') {
        clearUserScopedCache();
        setSession(null);
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        await loadProfile(nextSession.user);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signInWithGoogle = useCallback(async (redirectPath = '/auth/callback') => {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    setError(null);
    const { error: oErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${redirectPath}`,
        queryParams: { access_type: 'offline', prompt: 'select_account' },
      },
    });
    if (oErr) {
      setError(oErr.message);
      throw oErr;
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    setError(null);
    const { error: sErr } = await supabase.auth.signInWithPassword({ email, password });
    if (sErr) {
      setError(sErr.message);
      throw sErr;
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (email: string, password: string, fullName: string, educationalInstitution?: string) => {
      if (!supabase) throw new Error('Supabase authentication is not configured.');
      setError(null);
      const { data, error: sErr } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: fullName.trim(),
            educational_institution: educationalInstitution?.trim() || null,
            accepted_policies: true,
            terms_version: CURRENT_TERMS_VERSION,
            privacy_policy_version: CURRENT_PRIVACY_VERSION,
          },
        },
      });
      if (sErr) {
        setError(sErr.message);
        throw sErr;
      }
      if (data.user && data.session) {
        await supabase.from('policy_acceptances').upsert(
          {
            user_id: data.user.id,
            terms_version: CURRENT_TERMS_VERSION,
            privacy_policy_version: CURRENT_PRIVACY_VERSION,
          },
          { onConflict: 'user_id,terms_version,privacy_policy_version' }
        );
      }
      return { needsVerification: !data.session };
    },
    []
  );

  const verifyEmailOtp = useCallback(async (email: string, token: string) => {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    setError(null);
    const { error: vErr } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: token.trim(),
      type: 'signup',
    });
    if (vErr) {
      setError(vErr.message);
      throw vErr;
    }
  }, []);

  const resendVerificationOtp = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    setError(null);
    const { error: rErr } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (rErr) {
      setError(rErr.message);
      throw rErr;
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    setError(null);
    const { error: rErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    if (rErr) {
      setError(rErr.message);
      throw rErr;
    }
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    setError(null);
    const { error: uErr } = await supabase.auth.updateUser({ password: newPassword });
    if (uErr) {
      setError(uErr.message);
      throw uErr;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    clearUserScopedCache();
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) await loadProfile(user);
  }, [user, loadProfile]);

  const updateProfile = useCallback(
    async (partial: Partial<UserProfileRecord>) => {
      if (!supabase || !user) return;
      const { data, error: uErr } = await supabase
        .from('profiles')
        .update({ ...partial, last_active_at: new Date().toISOString() })
        .eq('id', user.id)
        .select('*')
        .single();
      if (uErr) throw uErr;
      setProfile(data as UserProfileRecord);
    },
    [user]
  );

  const deleteAccount = useCallback(async () => {
    if (!supabase || !session) throw new Error('Not authenticated');
    const { error: fnErr } = await supabase.functions.invoke('delete-account', {
      body: { confirm: 'DELETE' },
    });
    if (fnErr) throw fnErr;
    await signOut();
  }, [session, signOut]);

  return (
    <AuthContext.Provider
      value={{
        configured,
        loading,
        session,
        user,
        profile,
        error,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        verifyEmailOtp,
        resendVerificationOtp,
        resetPassword,
        updatePassword,
        signOut,
        refreshProfile,
        updateProfile,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
