export type IntroPhase = 'idle' | 'bubbles' | 'box' | 'countdown' | 'burst' | 'done';

export const USER_SCHEMA_LIMITS = {
  nameMin: 1,
  nameMax: 80,
  emailMin: 3,
  emailMax: 160,
  passwordMin: 6,
  passwordMax: 128,
  uidPattern: /^[a-zA-Z0-9_\-]+$/,
} as const;

export const BUBBLE_STAGE_DURATION_MS = 5200;
export const BUBBLE_POP_ADVANCE_TARGET = 5;
export const COUNTDOWN_START = 5;

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface SignUpValidationResult {
  valid: boolean;
  errors: {
    name?: string;
    email?: string;
    password?: string;
  };
  sanitized: {
    name: string;
    email: string;
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateSignUpForm(input: SignUpInput): SignUpValidationResult {
  const name = (input.name || '').trim().slice(0, USER_SCHEMA_LIMITS.nameMax);
  const email = (input.email || '').trim().toLowerCase().slice(0, USER_SCHEMA_LIMITS.emailMax);
  const password = input.password || '';

  const errors: SignUpValidationResult['errors'] = {};

  if (name.length < USER_SCHEMA_LIMITS.nameMin) {
    errors.name = 'Please enter your name.';
  }

  if (email.length < USER_SCHEMA_LIMITS.emailMin || !EMAIL_RE.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (password.length < USER_SCHEMA_LIMITS.passwordMin) {
    errors.password = 'Password must be at least 6 characters.';
  } else if (password.length > USER_SCHEMA_LIMITS.passwordMax) {
    errors.password = 'Password is too long.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: { name, email },
  };
}

export type AuthCardMode = 'signup' | 'signin';

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignInValidationResult {
  valid: boolean;
  errors: {
    email?: string;
    password?: string;
  };
  sanitized: {
    email: string;
  };
}

export function validateSignInForm(input: SignInInput): SignInValidationResult {
  const email = (input.email || '').trim().toLowerCase().slice(0, USER_SCHEMA_LIMITS.emailMax);
  const password = input.password || '';
  const errors: SignInValidationResult['errors'] = {};

  if (email.length < USER_SCHEMA_LIMITS.emailMin || !EMAIL_RE.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (password.length < USER_SCHEMA_LIMITS.passwordMin) {
    errors.password = 'Password must be at least 6 characters.';
  } else if (password.length > USER_SCHEMA_LIMITS.passwordMax) {
    errors.password = 'Password is too long.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: { email },
  };
}

export function shouldRunIntroCeremony(options: {
  search: string;
  hasCompletedBefore: boolean;
  isAuthenticated: boolean;
}): boolean {
  const params = new URLSearchParams(options.search || '');
  if (params.get('autostart') === '1') return false;
  if (params.get('replayIntro') === '1') return true;
  if (options.hasCompletedBefore || options.isAuthenticated) return false;
  return true;
}

export function isIntroCompletedWithProfile(
  introDoneFlag: string | null,
  hasValidProfile: boolean
): boolean {
  return introDoneFlag === '1' && hasValidProfile;
}

export function mapSupabaseAuthError(
  rawMessage: string,
  status: number | undefined,
  mode: AuthCardMode
): string {
  const msg = (rawMessage || '').toLowerCase();

  if (status === 429 || msg.includes('rate limit')) {
    return mode === 'signup'
      ? 'Too many sign-up emails were sent recently. Please wait a few minutes or switch to Sign in if you already have an account.'
      : 'Too many sign-in attempts right now. Please wait a moment and try again.';
  }

  if (msg.includes('email not confirmed') || msg.includes('not confirmed')) {
    return 'Please open the confirmation link sent to your email before signing in.';
  }

  if (mode === 'signup') {
    if (msg.includes('already registered') || msg.includes('already exists')) {
      return 'An account with this email already exists. Please switch to Sign in or check your password.';
    }
    if (msg.includes('password')) {
      return 'Please choose a password with at least 6 characters.';
    }
    if (msg.includes('invalid') && msg.includes('email')) {
      return 'Please enter a valid email address.';
    }
    return rawMessage || 'Could not complete sign-up right now. Please try again.';
  }

  return 'Incorrect email or password. Please try again.';
}

export function nextCountdownValue(current: number): { next: number; finished: boolean } {
  if (current <= 0) return { next: 0, finished: true };
  const next = current - 1;
  return { next, finished: next === 0 };
}

export interface BubbleConfig {
  id: number;
  xPercent: number;
  sizePx: number;
  delayMs: number;
  durationMs: number;
  swayPx: number;
  hueVariant: 'rose' | 'champagne' | 'blush' | 'wine';
  heartScale: number;
}

export function generateLoveBubbles(count = 16): BubbleConfig[] {
  const variants: BubbleConfig['hueVariant'][] = ['rose', 'champagne', 'blush', 'wine'];
  const bubbles: BubbleConfig[] = [];
  for (let i = 0; i < count; i++) {
    const lane = ((i * 37 + 11) % 86) + 7; // 7% .. 93%
    const sizePx = 56 + ((i * 19) % 42); // 56px .. 97px (generous tap targets)
    const delayMs = (i % 6) * 320 + Math.floor(i / 6) * 650;
    const durationMs = 5600 + ((i * 521) % 2800);
    const swayPx = 18 + ((i * 13) % 26);
    bubbles.push({
      id: i + 1,
      xPercent: lane,
      sizePx,
      delayMs,
      durationMs,
      swayPx,
      hueVariant: variants[i % variants.length],
      heartScale: 0.78 + ((i % 4) * 0.1),
    });
  }
  return bubbles;
}

export type GiftBurstKind =
  | 'mini-classic'
  | 'mini-premium'
  | 'mini-luxury'
  | 'letter'
  | 'polaroid'
  | 'heart-charm'
  | 'chocolate'
  | 'ribbon-curl';

export interface BurstGiftItem {
  id: number;
  kind: GiftBurstKind;
  angleDeg: number;
  velocityPx: number;
  spinDeg: number;
  scale: number;
  delayMs: number;
}

export function createBurstGifts(count = 34): BurstGiftItem[] {
  const kinds: GiftBurstKind[] = [
    'mini-classic',
    'mini-luxury',
    'letter',
    'polaroid',
    'mini-premium',
    'heart-charm',
    'chocolate',
    'ribbon-curl',
  ];
  const items: BurstGiftItem[] = [];
  for (let i = 0; i < count; i++) {
    // Upper fan (-165 deg to -15 deg) with dramatic full-canvas radial spread
    const ratio = count > 1 ? i / (count - 1) : 0.5;
    const baseAngle = -168 + ratio * 156;
    const jitter = ((i * 29) % 15) - 7;
    const velocityPx = 220 + ((i * 83) % 320);
    const spinDeg = (i % 2 === 0 ? 1 : -1) * (140 + ((i * 47) % 280));
    const scale = 0.76 + ((i * 17) % 48) / 100;
    items.push({
      id: i + 1,
      kind: kinds[i % kinds.length],
      angleDeg: baseAngle + jitter,
      velocityPx,
      spinDeg,
      scale,
      delayMs: (i % 5) * 28,
    });
  }
  return items;
}
