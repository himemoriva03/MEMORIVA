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
