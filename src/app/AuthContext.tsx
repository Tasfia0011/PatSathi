import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authService,
  type GoogleOAuthOptions,
  type SignInInput,
  type SignUpInput,
} from '../services/authService';
import { getSupabaseClient } from '../services/supabaseClient';
import { setAppLanguage } from '../i18n';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signIn: (input: SignInInput) => Promise<UserProfile>;
  signUp: (input: SignUpInput) => Promise<UserProfile>;
  signInWithGoogle: (options?: GoogleOAuthOptions) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const profile = await authService.getProfile();
      setUser(profile);
      if (profile?.preferredLanguage) {
        setAppLanguage(profile.preferredLanguage);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setLoading(false);
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void refreshProfile();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [refreshProfile]);

  const signIn = async (input: SignInInput) => {
    const profile = await authService.signIn(input);
    setUser(profile);
    if (profile.preferredLanguage) {
      setAppLanguage(profile.preferredLanguage);
    }
    return profile;
  };

  const signUp = async (input: SignUpInput) => {
    const profile = await authService.signUp(input);
    setUser(profile);
    if (profile.preferredLanguage) {
      setAppLanguage(profile.preferredLanguage);
    }
    return profile;
  };

  const signInWithGoogle = async (options?: GoogleOAuthOptions) => {
    await authService.signInWithGoogle(options);
  };

  const signOut = async () => {
    await authService.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, signIn, signUp, signInWithGoogle, signOut, refreshProfile }}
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
