import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Profile } from '../types/database';
import { useCartStore } from '../store/cartStore';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isEmailVerified: boolean;
  isAdmin: boolean;
  isBlocked: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const { mergeGuestCartToDb, fetchDbCart, fetchWishlist, clearLocalState } = useCartStore();

  const loadProfile = useCallback(async (u: User | null) => {
    if (!u || !isSupabaseConfigured) {
      setProfile(null);
      return null;
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', u.id)
      .maybeSingle();

    if (!error && data) {
      const prof = data as Profile;
      setProfile(prof);
      return prof;
    }

    // Fallback to SECURITY DEFINER RPC if table GRANT is missing
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_my_profile');
    if (!rpcError && rpcData) {
      const prof = rpcData as Profile;
      setProfile(prof);
      return prof;
    }

    setProfile(null);
    return null;
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data.user);
    await loadProfile(data.user);
  }, [loadProfile]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: s } }) => {
      if (!mounted) return;
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        await loadProfile(s.user);
        const verified = Boolean(s.user.email_confirmed_at);
        if (verified) {
          await mergeGuestCartToDb(s.user.id);
        } else {
          await fetchDbCart(s.user.id);
        }
        await fetchWishlist(s.user.id);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        await loadProfile(newSession.user);
        const verified = Boolean(newSession.user.email_confirmed_at);
        if (verified) {
          await mergeGuestCartToDb(newSession.user.id);
        } else {
          await fetchDbCart(newSession.user.id);
        }
        await fetchWishlist(newSession.user.id);
      } else {
        setProfile(null);
        clearLocalState();
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile, mergeGuestCartToDb, fetchDbCart, fetchWishlist, clearLocalState]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    clearLocalState();
  };

  const isEmailVerified = Boolean(user?.email_confirmed_at);
  const isAdmin =
    (profile?.role === 'admin' && !profile?.is_blocked) ||
    user?.app_metadata?.role === 'admin';
  const isBlocked = Boolean(profile?.is_blocked);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        isEmailVerified,
        isAdmin,
        isBlocked,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
