import { USER_SCHEMA_LIMITS } from './introRules';

export interface VisitorProfile {
  id?: string;
  name: string;
  email: string;
  mode: 'supabase' | 'local-fallback';
  joinedAt: string;
}

export interface OrderDraftSummary {
  box?: string;
  occasion?: string;
  city?: string;
}

export const PROFILE_STORAGE_KEY = 'memoriva_profile_v1';
export const INTRO_DONE_STORAGE_KEY = 'memoriva_intro_done_v1';
export const ORDER_DRAFT_STORAGE_KEY = 'memoriva_order_draft_v1';

export function getInitials(name?: string | null, email?: string | null): string {
  const cleanName = (name || '').trim();
  if (cleanName) {
    const parts = cleanName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return cleanName.slice(0, 2).toUpperCase();
  }
  const cleanEmail = (email || '').trim();
  if (cleanEmail) {
    return cleanEmail[0].toUpperCase();
  }
  return 'M';
}

export function validateProfileName(input: string): {
  valid: boolean;
  sanitized: string;
  error?: string;
} {
  const sanitized = (input || '').trim().slice(0, USER_SCHEMA_LIMITS.nameMax);
  if (sanitized.length < USER_SCHEMA_LIMITS.nameMin) {
    return {
      valid: false,
      sanitized,
      error: 'Please enter your name.',
    };
  }
  return { valid: true, sanitized };
}

export function parseStoredProfile(raw: string | null): VisitorProfile | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<VisitorProfile>;
    if (!parsed || typeof parsed !== 'object') return null;
    const name = typeof parsed.name === 'string' ? parsed.name.trim() : '';
    const email = typeof parsed.email === 'string' ? parsed.email.trim().toLowerCase() : '';
    if (!name || !email) return null;
    return {
      id: typeof parsed.id === 'string' ? parsed.id : undefined,
      name: name.slice(0, USER_SCHEMA_LIMITS.nameMax),
      email: email.slice(0, USER_SCHEMA_LIMITS.emailMax),
      mode: parsed.mode === 'supabase' ? 'supabase' : 'local-fallback',
      joinedAt: typeof parsed.joinedAt === 'string' && parsed.joinedAt ? parsed.joinedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function formatSavedDraftSummary(raw: string | null): OrderDraftSummary | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    const box = typeof parsed.box === 'string' && parsed.box.trim() ? parsed.box.trim() : undefined;
    const occasion =
      typeof parsed.occasion === 'string' && parsed.occasion.trim()
        ? parsed.occasion.trim()
        : undefined;
    const city = typeof parsed.city === 'string' && parsed.city.trim() ? parsed.city.trim() : undefined;
    if (!box && !occasion && !city) return null;
    return { box, occasion, city };
  } catch {
    return null;
  }
}

export function formatJoinedDate(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return 'Today';
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Today';
  }
}
