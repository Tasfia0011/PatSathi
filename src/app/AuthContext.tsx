import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  authService,
  type GoogleOAuthOptions,
  type SignInInput,
  type SignUpInput,
} from '../services/authService';
import { getSupabaseClient } from '../services/supabaseClient';
import { getSavedLanguage, hasSavedLanguage, setAppLanguage } from '../i18n';
import type { LanguageCode, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signIn: (input: SignInInput) => Promise<UserProfile>;
  signUp: (input: SignUpInput) => Promise<UserProfile>;
  signInWithGoogle: (options?: GoogleOAuthOptions) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setLanguage: (lang: LanguageCode) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function reconcileLanguagePreference(profile: UserProfile | null): UserProfile | null {
  if (!profile) return null;
  // Never overwrite an explicitly persisted browser language choice (e.g. on tab focus / token refresh).
  if (hasSavedLanguage()) {
    const saved = getSavedLanguage();
    return profile.preferredLanguage === saved
      ? profile
      : { ...profile, preferredLanguage: saved };
  }
  if (profile.preferredLanguage) {
    setAppLanguage(profile.preferredLanguage);
  }
  return profile;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const authSeqRef = useRef(0);

  const syncProfile = useCallback(async (authUserHint?: User) => {
    const seq = ++authSeqRef.current;
    try {
      const rawProfile = await authService.getProfile(authUserHint);
      if (seq !== authSeqRef.current) return;
      const profile = reconcileLanguagePreference(rawProfile);
      setUser(profile);
    } catch (err) {
      if (seq !== authSeqRef.current) return;
      console.error('Auth profile sync failed:', err);
      setUser(null);
    } finally {
      if (seq === authSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    await syncProfile();
  }, [syncProfile]);

  useEffect(() => {
    void syncProfile();

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        authSeqRef.current += 1;
        setUser(null);
        setLoading(false);
      } else if (
        event === 'INITIAL_SESSION' ||
        event === 'SIGNED_IN' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED'
      ) {
        if (!session?.user) {
          authSeqRef.current += 1;
          setUser(null);
          setLoading(false);
          return;
        }
        void syncProfile(session.user);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [syncProfile]);

  const setLanguage = useCallback(
    async (lang: LanguageCode) => {
      setAppLanguage(lang);
      setUser((prev) => (prev ? { ...prev, preferredLanguage: lang } : prev));
      if (user) {
        try {
          await authService.updateProfile(user.id, { preferredLanguage: lang });
        } catch (err) {
          console.warn('Unable to sync preferred language to profile:', err);
        }
      }
    },
    [user],
  );

  const signIn = async (input: SignInInput) => {
    const seq = ++authSeqRef.current;
    const rawProfile = await authService.signIn(input);
    const profile = reconcileLanguagePreference(rawProfile) ?? rawProfile;
    if (seq >= authSeqRef.current) {
      authSeqRef.current = seq;
    } else {
      authSeqRef.current += 1;
    }
    setUser(profile);
    setLoading(false);
    return profile;
  };

  const signUp = async (input: SignUpInput) => {
    const seq = ++authSeqRef.current;
    const rawProfile = await authService.signUp(input);
    const profile = reconcileLanguagePreference(rawProfile) ?? rawProfile;
    if (seq >= authSeqRef.current) {
      authSeqRef.current = seq;
    } else {
      authSeqRef.current += 1;
    }
    setUser(profile);
    setLoading(false);
    return profile;
  };

  const signInWithGoogle = async (options?: GoogleOAuthOptions) => {
    await authService.signInWithGoogle(options);
  };

  const signOut = async () => {
    authSeqRef.current += 1;
    await authService.signOut();
    setUser(null);
    setLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
        refreshProfile,
        setLanguage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
