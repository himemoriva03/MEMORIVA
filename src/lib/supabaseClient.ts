import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { USER_SCHEMA_LIMITS } from '../introRules';

declare const __MEMORIVA_SUPABASE_URL__: string;
declare const __MEMORIVA_SUPABASE_ANON_KEY__: string;

const supabaseUrl = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
  (typeof __MEMORIVA_SUPABASE_URL__ !== 'undefined' ? __MEMORIVA_SUPABASE_URL__ : '')
).trim();

const supabaseAnonKey = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) ||
  (typeof __MEMORIVA_SUPABASE_ANON_KEY__ !== 'undefined' ? __MEMORIVA_SUPABASE_ANON_KEY__ : '')
).trim();

function isValidSupabaseUrl(url: string): boolean {
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) || /^https?:\/\/.+/.test(url);
}

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseUrl.includes('your-project-id') &&
  !supabaseAnonKey.includes('your-supabase-anon-key') &&
  isValidSupabaseUrl(supabaseUrl);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export interface SignUpAccountResult {
  ok: boolean;
  mode: 'supabase' | 'local-fallback';
  name: string;
  email: string;
  errorMessage?: string;
}

async function upsertProfile(user: User, safeName: string, safeEmail: string): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('profiles').upsert(
      {
        id: user.id,
        name: safeName,
        email: safeEmail,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
  } catch {
    // Non-fatal if profiles table has not been created yet in the user's Supabase project
  }
}

export async function getActiveSupabaseUser(): Promise<User | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user ?? null;
  } catch {
    return null;
  }
}

export async function signUpVisitor(
  name: string,
  email: string,
  password: string
): Promise<SignUpAccountResult> {
  const safeName = name.trim().slice(0, USER_SCHEMA_LIMITS.nameMax);
  const safeEmail = email.trim().toLowerCase().slice(0, USER_SCHEMA_LIMITS.emailMax);

  if (!supabase) {
    return {
      ok: true,
      mode: 'local-fallback',
      name: safeName,
      email: safeEmail,
    };
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email: safeEmail,
      password,
      options: {
        data: {
          full_name: safeName,
        },
      },
    });

    if (error) {
      const msg = (error.message || '').toLowerCase();

      if (msg.includes('already registered') || msg.includes('already exists')) {
        const signInRes = await supabase.auth.signInWithPassword({
          email: safeEmail,
          password,
        });
        if (!signInRes.error && signInRes.data.user) {
          await upsertProfile(signInRes.data.user, safeName, safeEmail);
          return {
            ok: true,
            mode: 'supabase',
            name:
              String(signInRes.data.user.user_metadata?.full_name || '').trim() || safeName,
            email: safeEmail,
          };
        }
        return {
          ok: false,
          mode: 'supabase',
          name: safeName,
          email: safeEmail,
          errorMessage: 'An account with this email already exists. Please check your password.',
        };
      }

      if (msg.includes('password')) {
        return {
          ok: false,
          mode: 'supabase',
          name: safeName,
          email: safeEmail,
          errorMessage: 'Please choose a password with at least 6 characters.',
        };
      }

      if (msg.includes('invalid') && msg.includes('email')) {
        return {
          ok: false,
          mode: 'supabase',
          name: safeName,
          email: safeEmail,
          errorMessage: 'Please enter a valid email address.',
        };
      }

      return {
        ok: false,
        mode: 'supabase',
        name: safeName,
        email: safeEmail,
        errorMessage: error.message || 'Could not complete sign-up right now. Please try again.',
      };
    }

    if (data.user && data.session) {
      await upsertProfile(data.user, safeName, safeEmail);
    }

    return {
      ok: true,
      mode: 'supabase',
      name: safeName,
      email: safeEmail,
    };
  } catch {
    return {
      ok: true,
      mode: 'local-fallback',
      name: safeName,
      email: safeEmail,
    };
  }
}

export interface ActiveProfileRecord {
  id: string;
  name: string;
  email: string;
  joinedAt: string;
  mode: 'supabase';
}

export async function getActiveVisitorProfile(): Promise<ActiveProfileRecord | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;

    let resolvedName = String(user.user_metadata?.full_name || '').trim();
    let resolvedEmail = (user.email || '').trim().toLowerCase();
    let joinedAt = user.created_at || new Date().toISOString();

    try {
      const { data: row } = await supabase
        .from('profiles')
        .select('name, email, created_at')
        .eq('id', user.id)
        .maybeSingle();

      if (row) {
        if (typeof row.name === 'string' && row.name.trim()) resolvedName = row.name.trim();
        if (typeof row.email === 'string' && row.email.trim()) {
          resolvedEmail = row.email.trim().toLowerCase();
        }
        if (typeof row.created_at === 'string' && row.created_at) joinedAt = row.created_at;
      }
    } catch {
      // Fall back to Supabase auth metadata if profiles table is not created yet
    }

    if (!resolvedName) {
      resolvedName = resolvedEmail ? resolvedEmail.split('@')[0] : 'Friend';
    }

    return {
      id: user.id,
      name: resolvedName.slice(0, USER_SCHEMA_LIMITS.nameMax),
      email: resolvedEmail.slice(0, USER_SCHEMA_LIMITS.emailMax),
      joinedAt,
      mode: 'supabase',
    };
  } catch {
    return null;
  }
}

export async function signInVisitor(
  email: string,
  password: string
): Promise<SignUpAccountResult> {
  const safeEmail = email.trim().toLowerCase().slice(0, USER_SCHEMA_LIMITS.emailMax);
  const fallbackName = safeEmail.split('@')[0] || 'Friend';

  if (!supabase) {
    return {
      ok: true,
      mode: 'local-fallback',
      name: fallbackName,
      email: safeEmail,
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: safeEmail,
      password,
    });

    if (error || !data.user) {
      return {
        ok: false,
        mode: 'supabase',
        name: fallbackName,
        email: safeEmail,
        errorMessage: 'Incorrect email or password. Please try again.',
      };
    }

    const active = await getActiveVisitorProfile();
    return {
      ok: true,
      mode: 'supabase',
      name: active?.name || String(data.user.user_metadata?.full_name || '').trim() || fallbackName,
      email: active?.email || safeEmail,
    };
  } catch {
    return {
      ok: false,
      mode: 'supabase',
      name: fallbackName,
      email: safeEmail,
      errorMessage: 'Could not sign in right now. Please try again.',
    };
  }
}

export async function updateVisitorProfileName(
  name: string
): Promise<{ ok: boolean; name: string; errorMessage?: string }> {
  const safeName = name.trim().slice(0, USER_SCHEMA_LIMITS.nameMax);
  if (!safeName) {
    return { ok: false, name: '', errorMessage: 'Please enter your name.' };
  }

  if (!supabase) {
    return { ok: true, name: safeName };
  }

  try {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) {
      return { ok: true, name: safeName };
    }

    await supabase.auth.updateUser({ data: { full_name: safeName } });
    await upsertProfile(user, safeName, (user.email || '').trim().toLowerCase());
    return { ok: true, name: safeName };
  } catch {
    return { ok: true, name: safeName };
  }
}

export async function signOutVisitor(): Promise<{ ok: boolean }> {
  if (!supabase) return { ok: true };
  try {
    await supabase.auth.signOut();
  } catch {
    // Always allow client sign-out to finish cleanly
  }
  return { ok: true };
}
