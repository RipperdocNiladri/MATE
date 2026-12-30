import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface UserProfileRecord {
  id: string;
  email: string;
  full_name: string | null;
  display_name: string;
  avatar_url: string | null;
  timezone: string;
  daily_study_goal_minutes: number;
  onboarding_completed: boolean;
  last_active_at: string;
  created_at: string;
}

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: UserProfileRecord | null;
  error: string | null;
  signInWithGoogle: (redirectPath?: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, fullName: string) => Promise<{ needsVerification: boolean }>;
  resetPassword: (email: string) => Promise<void>;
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

  const signUpWithEmail = useCallback(async (email: string, password: string, fullName: string) => {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    setError(null);
    const { data, error: sErr } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: { full_name: fullName.trim() },
      },
    });
    if (sErr) {
      setError(sErr.message);
      throw sErr;
    }
    return { needsVerification: !data.session };
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    setError(null);
    const { error: rErr } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/settings`,
    });
    if (rErr) {
      setError(rErr.message);
      throw rErr;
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
        resetPassword,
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
