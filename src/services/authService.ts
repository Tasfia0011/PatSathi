import type { User } from '@supabase/supabase-js';
import type { LanguageCode, LinkedAuthAccount, UserProfile, UserRole } from '../types';
import { generateId, loadDatabase, saveDatabase } from './mockDb';
import { getSupabaseClient } from './supabaseClient';

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
  role: Extract<UserRole, 'farmer' | 'buyer' | 'trader'>;
  district?: string;
  phone?: string;
  preferredLanguage?: LanguageCode;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface GoogleOAuthOptions {
  role?: Extract<UserRole, 'farmer' | 'buyer' | 'trader'>;
  district?: string;
  phone?: string;
  preferredLanguage?: LanguageCode;
  returnTo?: string;
}

const PENDING_OAUTH_KEY = 'patshathi_pending_oauth_onboarding';

interface PendingOAuthPayload {
  role?: Extract<UserRole, 'farmer' | 'buyer' | 'trader'>;
  district?: string;
  phone?: string;
  preferredLanguage?: LanguageCode;
  returnTo?: string;
}

function savePendingOAuth(payload: PendingOAuthPayload): void {
  try {
    localStorage.setItem(PENDING_OAUTH_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

function consumePendingOAuth(): PendingOAuthPayload | null {
  try {
    const raw = localStorage.getItem(PENDING_OAUTH_KEY);
    if (!raw) return null;
    localStorage.removeItem(PENDING_OAUTH_KEY);
    return JSON.parse(raw) as PendingOAuthPayload;
  } catch {
    return null;
  }
}

export interface DbProfileRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  district: string | null;
  role: UserRole;
  seller_status: UserProfile['sellerStatus'];
  suspended: boolean;
  preferred_language: LanguageCode;
  avatar_url: string | null;
  auth_provider: string;
  google_sub: string | null;
  onboarding_completed: boolean;
  credentials: string | null;
  created_at: string;
}

export function mapProfileRow(row: DbProfileRow): UserProfile {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? undefined,
    district: row.district ?? undefined,
    role: row.role,
    sellerStatus: row.seller_status,
    suspended: row.suspended,
    preferredLanguage: row.preferred_language,
    avatarUrl: row.avatar_url ?? undefined,
    authProvider: row.auth_provider,
    googleSub: row.google_sub ?? undefined,
    onboardingCompleted: row.onboarding_completed,
    credentials: row.credentials ?? undefined,
    createdAt: row.created_at,
  };
}

function toPublicProfile(user: UserProfile & { password?: string }): UserProfile {
  const { password: _password, ...profile } = user;
  return profile;
}

const SELF_REGISTER_ROLES: ReadonlyArray<Extract<UserRole, 'farmer' | 'buyer' | 'trader'>> = [
  'farmer',
  'buyer',
  'trader',
];

const PROFILE_RETRY_DELAYS_MS = [150, 300, 500];
const inFlightProfileRequests = new Map<string, Promise<DbProfileRow>>();

function resolveSelfRegisterRole(
  rawRole: unknown,
): Extract<UserRole, 'farmer' | 'buyer' | 'trader'> {
  if (
    typeof rawRole === 'string' &&
    SELF_REGISTER_ROLES.includes(rawRole as Extract<UserRole, 'farmer' | 'buyer' | 'trader'>)
  ) {
    return rawRole as Extract<UserRole, 'farmer' | 'buyer' | 'trader'>;
  }
  return 'buyer';
}

async function fetchTriggerProfileRow(authUser: User): Promise<DbProfileRow> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  for (let attempt = 0; attempt <= PROFILE_RETRY_DELAYS_MS.length; attempt++) {
    const { data: row, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle<DbProfileRow>();

    if (error) {
      throw new Error(error.message);
    }
    if (row) {
      if (row.suspended) {
        await supabase.auth.signOut();
        throw new Error('ACCOUNT_SUSPENDED');
      }
      return row;
    }
    if (attempt < PROFILE_RETRY_DELAYS_MS.length) {
      await new Promise((r) => setTimeout(r, PROFILE_RETRY_DELAYS_MS[attempt]));
    }
  }

  throw new Error('Profile record was not created by auth trigger.');
}

async function getCachedTriggerProfileRow(authUser: User): Promise<DbProfileRow> {
  let pending = inFlightProfileRequests.get(authUser.id);
  if (!pending) {
    pending = fetchTriggerProfileRow(authUser).finally(() => {
      inFlightProfileRequests.delete(authUser.id);
    });
    inFlightProfileRequests.set(authUser.id, pending);
  }
  return await pending;
}

async function fetchOrBuildProfile(authUser: User): Promise<UserProfile> {
  const row = await getCachedTriggerProfileRow(authUser);
  return mapProfileRow(row);
}

async function syncNewSignupProfile(row: DbProfileRow, input: SignUpInput): Promise<UserProfile> {
  const supabase = getSupabaseClient();
  if (!supabase) return mapProfileRow(row);

  // Never overwrite privileged, approved, or previously existing accounts.
  if (row.role === 'admin' || row.role === 'grader' || row.seller_status === 'approved') {
    return mapProfileRow(row);
  }
  const createdMs = new Date(row.created_at).getTime();
  const isFreshProfile = Number.isFinite(createdMs) && Date.now() - createdMs < 10 * 60 * 1000;
  if (!isFreshProfile) {
    return mapProfileRow(row);
  }

  const desiredName = input.name.trim();
  const desiredRole = resolveSelfRegisterRole(input.role);
  const desiredDistrict = input.district ?? null;
  const desiredPhone = input.phone?.trim() || null;
  const desiredLang: LanguageCode = input.preferredLanguage === 'bn' ? 'bn' : 'en';

  const nonRoleUpdates: Record<string, unknown> = {};
  if (desiredName && row.name !== desiredName) nonRoleUpdates.name = desiredName;
  if (desiredDistrict && row.district !== desiredDistrict) nonRoleUpdates.district = desiredDistrict;
  if (desiredPhone !== null && row.phone !== desiredPhone) nonRoleUpdates.phone = desiredPhone;
  if (row.preferred_language !== desiredLang) nonRoleUpdates.preferred_language = desiredLang;
  if (!row.onboarding_completed) nonRoleUpdates.onboarding_completed = true;

  const updates: Record<string, unknown> = { ...nonRoleUpdates };
  if (row.role !== desiredRole) {
    updates.role = desiredRole;
  }

  if (Object.keys(updates).length === 0) {
    return mapProfileRow(row);
  }

  const { data: updated, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', row.id)
    .select('*')
    .single<DbProfileRow>();

  if (!error && updated) {
    return mapProfileRow(updated);
  }

  // If RLS blocks role update, still sync safe profile fields without failing signup.
  if (updates.role !== undefined && Object.keys(nonRoleUpdates).length > 0) {
    const { data: partial, error: partialErr } = await supabase
      .from('profiles')
      .update(nonRoleUpdates)
      .eq('id', row.id)
      .select('*')
      .single<DbProfileRow>();
    if (!partialErr && partial) {
      return mapProfileRow(partial);
    }
  }

  return mapProfileRow(row);
}

export const authService = {
  async signUp(input: SignUpInput): Promise<UserProfile> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const preferredLang = input.preferredLanguage ?? 'en';
      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            name: input.name.trim(),
            role: input.role,
            district: input.district,
            phone: input.phone,
            preferredLanguage: preferredLang,
            preferred_language: preferredLang,
          },
        },
      });
      if (error) throw new Error(error.message);
      if (!data.session) {
        throw new Error('EMAIL_CONFIRMATION_REQUIRED');
      }
      if (data.user) {
        const row = await getCachedTriggerProfileRow(data.user);
        return await syncNewSignupProfile(row, input);
      }
      throw new Error('Unable to load created profile');
    }

    const db = loadDatabase();
    const exists = db.users.some((u) => u.email.toLowerCase() === input.email.trim().toLowerCase());
    if (exists) {
      throw new Error('An account with this email already exists.');
    }
    const newUser: UserProfile & { password: string } = {
      id: generateId('u'),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
      role: input.role,
      district: input.district,
      phone: input.phone,
      sellerStatus: 'none',
      preferredLanguage: input.preferredLanguage ?? 'en',
      onboardingCompleted: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    db.currentUserId = newUser.id;
    saveDatabase(db);
    return toPublicProfile(newUser);
  },

  async signIn(input: SignInInput): Promise<UserProfile> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: input.email.trim(),
        password: input.password,
      });
      if (error) throw new Error(error.message);
      if (data.user) {
        return await fetchOrBuildProfile(data.user);
      }
      throw new Error('INVALID_CREDENTIALS');
    }

    const db = loadDatabase();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === input.email.trim().toLowerCase() && u.password === input.password,
    );
    if (!user) {
      throw new Error('INVALID_CREDENTIALS');
    }
    if (user.suspended) {
      throw new Error('ACCOUNT_SUSPENDED');
    }
    db.currentUserId = user.id;
    saveDatabase(db);
    return toPublicProfile(user);
  },

  async signInWithGoogle(options: GoogleOAuthOptions = {}): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is not configured for Google sign-in.');
    }

    savePendingOAuth({
      role: options.role,
      district: options.district,
      phone: options.phone,
      preferredLanguage: options.preferredLanguage,
      returnTo: options.returnTo,
    });

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        skipBrowserRedirect: true,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });
    if (error) {
      throw new Error(error.message);
    }
    if (!data?.url) {
      throw new Error('Unable to generate Google authentication URL.');
    }

    // Probe authorize URL before leaving the page so provider errors are handled gracefully in-app
    try {
      const probe = await fetch(data.url, { method: 'GET', redirect: 'manual' });
      if (probe.status >= 400) {
        const body = (await probe.json().catch(() => ({}))) as { msg?: string; error_code?: string };
        if (body.msg?.toLowerCase().includes('provider is not enabled')) {
          throw new Error('GOOGLE_PROVIDER_NOT_ENABLED');
        }
        throw new Error(body.msg || 'Google sign-in is not configured in Supabase.');
      }
    } catch (err) {
      if (err instanceof Error && (err.message === 'GOOGLE_PROVIDER_NOT_ENABLED' || err.message.includes('Google'))) {
        throw err;
      }
      // Network/opaque redirect responses proceed to full browser navigation
    }

    window.location.assign(data.url);
  },

  async linkGoogleAccount(): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.linkIdentity({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        skipBrowserRedirect: true,
      },
    });
    if (error) {
      if (error.message.toLowerCase().includes('provider is not enabled')) {
        throw new Error('GOOGLE_PROVIDER_NOT_ENABLED');
      }
      throw new Error(error.message);
    }
    if (data?.url) {
      window.location.assign(data.url);
    }
  },

  async handleOAuthCallback(): Promise<{
    profile: UserProfile;
    needsOnboarding: boolean;
    returnTo: string;
    provider: string;
  }> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured.');

    const urlParams = new URLSearchParams(window.location.search);
    const errorDesc = urlParams.get('error_description') || urlParams.get('error');
    if (errorDesc) {
      throw new Error(errorDesc);
    }

    const code = urlParams.get('code');
    let {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session && code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) throw new Error(error.message);
      session = data.session;
    }

    if (!session?.user) {
      throw new Error('No active session after Google authentication.');
    }

    const pending = consumePendingOAuth();
    let profile = await fetchOrBuildProfile(session.user);

    if (!profile.onboardingCompleted && pending?.role) {
      profile = await authService.completeOAuthOnboarding(profile.id, {
        name: profile.name,
        role: pending.role,
        district: pending.district || 'Faridpur',
        phone: pending.phone,
        preferredLanguage: pending.preferredLanguage ?? profile.preferredLanguage,
      });
    }

    return {
      profile,
      needsOnboarding: !profile.onboardingCompleted,
      returnTo: pending?.returnTo || '/dashboard',
      provider:
        (session.user.app_metadata?.provider as string | undefined) ||
        profile.authProvider ||
        'email',
    };
  },

  async completeOAuthOnboarding(
    userId: string,
    input: {
      name: string;
      role: Extract<UserRole, 'farmer' | 'buyer' | 'trader'>;
      district: string;
      phone?: string;
      preferredLanguage: LanguageCode;
    },
  ): Promise<UserProfile> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured.');

    const { data, error } = await supabase
      .from('profiles')
      .update({
        name: input.name.trim(),
        role: input.role,
        district: input.district,
        phone: input.phone?.trim() || null,
        preferred_language: input.preferredLanguage,
        onboarding_completed: true,
      })
      .eq('id', userId)
      .select('*')
      .single<DbProfileRow>();

    if (error) throw new Error(error.message);
    return mapProfileRow(data);
  },

  async signOut(): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    const db = loadDatabase();
    db.currentUserId = null;
    saveDatabase(db);
  },

  async getProfile(authUserHint?: User): Promise<UserProfile | null> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let authUser = authUserHint;
      if (!authUser) {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        authUser = session?.user;
      }
      if (!authUser) return null;
      try {
        return await fetchOrBuildProfile(authUser);
      } catch (err) {
        console.error('Failed to load or build user profile:', err);
        return null;
      }
    }

    const db = loadDatabase();
    if (!db.currentUserId) return null;
    const user = db.users.find((u) => u.id === db.currentUserId);
    if (!user || user.suspended) {
      db.currentUserId = null;
      saveDatabase(db);
      return null;
    }
    return toPublicProfile(user);
  },

  async updateProfile(
    userId: string,
    updates: Partial<Pick<UserProfile, 'name' | 'phone' | 'district' | 'preferredLanguage' | 'credentials'>>,
  ): Promise<UserProfile> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const payload: Record<string, unknown> = {};
      if (updates.name !== undefined) payload.name = updates.name.trim();
      if (updates.phone !== undefined) payload.phone = updates.phone.trim() || null;
      if (updates.district !== undefined) payload.district = updates.district;
      if (updates.preferredLanguage !== undefined) {
        payload.preferred_language = updates.preferredLanguage;
      }
      if (updates.credentials !== undefined) {
        payload.credentials = updates.credentials.trim() || null;
      }
      const { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', userId)
        .select('*')
        .single<DbProfileRow>();
      if (error) throw new Error(error.message);
      return mapProfileRow(data);
    }

    const db = loadDatabase();
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found');
    db.users[idx] = { ...db.users[idx], ...updates };
    saveDatabase(db);
    return toPublicProfile(db.users[idx]);
  },

  async listLinkedAccounts(userId: string): Promise<LinkedAuthAccount[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from('user_auth_accounts')
      .select('*')
      .eq('user_id', userId)
      .order('last_sign_in_at', { ascending: false });

    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => ({
      id: row.id as string,
      userId: row.user_id as string,
      provider: row.provider as 'google' | 'email',
      providerAccountId: row.provider_account_id as string,
      email: row.email as string,
      fullName: (row.full_name as string | null) ?? undefined,
      avatarUrl: (row.avatar_url as string | null) ?? undefined,
      lastSignInAt: row.last_sign_in_at as string,
      createdAt: row.created_at as string,
    }));
  },

  listDemoAccounts(): Array<{ label: string; email: string; password: string; role: UserRole; sellerStatus?: string }> {
    return [
      { label: 'Farmer (Rahim Uddin)', email: 'farmer@patshathi.demo', password: 'demo123', role: 'farmer' },
      { label: 'Buyer (Nusrat Jahan)', email: 'buyer@patshathi.demo', password: 'demo123', role: 'buyer' },
      { label: 'Approved Seller (Tangail Craft)', email: 'seller@patshathi.demo', password: 'demo123', role: 'buyer', sellerStatus: 'approved' },
      { label: 'Trader (Kamal Hossain)', email: 'trader@patshathi.demo', password: 'demo123', role: 'trader' },
      { label: 'Grader (Dr. Selina Akter)', email: 'grader@patshathi.demo', password: 'demo123', role: 'grader' },
      { label: 'Admin (Tariqul Islam)', email: 'admin@patshathi.demo', password: 'demo123', role: 'admin' },
    ];
  },
};
