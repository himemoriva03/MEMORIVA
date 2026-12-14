import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  COUNTDOWN_START,
  validateSignInForm,
  validateSignUpForm,
  type AuthCardMode,
} from '../../introRules';
import { signInVisitor, signUpVisitor } from '../../lib/supabaseClient';

const PAPER_TEXTURE_URL = '/src/assets/images/memoriva_paper_texture_1797263908479.jpg';
const PAPER_FALLBACK_GRAIN =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240' viewBox='0 0 240 240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 0.72 0 0 0 0 0.62 0 0 0 0 0.54 0 0 0 0.18 0'/%3E%3C/filter%3E%3Crect width='240' height='240' fill='%23f8f0e6'/%3E%3Crect width='240' height='240' filter='url(%23n)'/%3E%3C/svg%3E";

interface GiftBoxAuthStageProps {
  phase: 'box' | 'countdown';
  initialAuthMode?: AuthCardMode;
  noticeMessage?: string;
  countdownValue: number;
  visitorName: string;
  onAuthSuccess: (name: string, email: string, mode: 'supabase' | 'local-fallback') => void;
}

export const GiftBoxAuthStage: React.FC<GiftBoxAuthStageProps> = ({
  phase,
  initialAuthMode = 'signup',
  noticeMessage = '',
  countdownValue,
  visitorName,
  onAuthSuccess,
}) => {
  const [authMode, setAuthMode] = useState<AuthCardMode>(initialAuthMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    form?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setAuthMode(initialAuthMode);
    setErrors({});
  }, [initialAuthMode]);

  const switchAuthMode = (nextMode: AuthCardMode) => {
    if (submitting || nextMode === authMode) return;
    setAuthMode(nextMode);
    setErrors({});
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || phase !== 'box') return;

    if (authMode === 'signup') {
      const validation = validateSignUpForm({ name, email, password });
      if (!validation.valid) {
        setErrors(validation.errors);
        return;
      }

      setErrors({});
      setSubmitting(true);

      const result = await signUpVisitor(
        validation.sanitized.name,
        validation.sanitized.email,
        password
      );

      if (!mountedRef.current) return;
      setSubmitting(false);

      if (!result.ok) {
        setErrors({
          form: result.errorMessage || 'Could not complete sign-up. Please try again.',
        });
        return;
      }

      onAuthSuccess(result.name, result.email, result.mode);
      return;
    }

    const validation = validateSignInForm({ email, password });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    const result = await signInVisitor(validation.sanitized.email, password);

    if (!mountedRef.current) return;
    setSubmitting(false);

    if (!result.ok) {
      setErrors({
        form: result.errorMessage || 'Could not sign in. Please check your details.',
      });
      return;
    }

    onAuthSuccess(result.name, result.email, result.mode);
  };

  // Escalating box anticipation shake as countdown approaches 0
  const isCounting = phase === 'countdown';
  const shakeAmplitude = isCounting
    ? countdownValue <= 1
      ? 5.5
      : countdownValue <= 2
        ? 3.8
        : countdownValue <= 3
          ? 2.2
          : 1.1
    : 0;

  const progressRatio = isCounting ? (COUNTDOWN_START - countdownValue) / COUNTDOWN_START : 0;
  const ringCircumference = 2 * Math.PI * 52;
  const ringDashOffset = ringCircumference * (1 - progressRatio);

  return (
    <motion.div
      className="fixed inset-0 flex items-center justify-center overflow-y-auto px-4 py-6 sm:py-10"
      style={{
        background:
          'radial-gradient(circle at 50% 35%, #fffaf5 0%, #f6ede4 58%, #e9d7cb 100%)',
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55 }}
      data-testid="gift-box-stage"
    >
      {/* Subtle warm radial glow behind the box, brightening during countdown */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        animate={{
          opacity: isCounting ? 0.55 + progressRatio * 0.45 : 0.35,
          scale: isCounting ? 1 + progressRatio * 0.14 : 1,
        }}
        transition={{ duration: 0.45 }}
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(231, 169, 180, 0.38) 0%, rgba(90, 18, 34, 0.08) 42%, transparent 72%)',
        }}
      />

      {/* Closed Gift Box Container */}
      <motion.div
        className="relative z-10 w-full max-w-[440px]"
        initial={{ opacity: 0, y: 46, scale: 0.9 }}
        animate={{
          opacity: 1,
          y: 0,
          scale: isCounting && countdownValue <= 1 ? [1, 1.028, 0.99, 1.02] : 1,
          x: shakeAmplitude > 0 ? [0, -shakeAmplitude, shakeAmplitude, -shakeAmplitude * 0.7, 0] : 0,
          rotate:
            shakeAmplitude > 0
              ? [0, -shakeAmplitude * 0.28, shakeAmplitude * 0.28, -shakeAmplitude * 0.18, 0]
              : 0,
        }}
        transition={
          isCounting
            ? {
                duration: Math.max(0.24, 0.52 - progressRatio * 0.22),
                repeat: Infinity,
                ease: 'easeInOut',
              }
            : { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
        }
      >
        {/* Sculpted Satin Bow sitting atop the Closed Lid */}
        <div className="relative z-30 mx-auto -mb-3 flex justify-center" aria-hidden="true">
          <svg
            viewBox="0 0 220 76"
            className="h-[62px] w-[184px] drop-shadow-[0_6px_12px_rgba(42,18,24,0.22)] sm:h-[70px] sm:w-[208px]"
          >
            <defs>
              <linearGradient id="introRibbonLoopL" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#a82a45" />
                <stop offset="55%" stopColor="#7c192f" />
                <stop offset="100%" stopColor="#520f1e" />
              </linearGradient>
              <linearGradient id="introRibbonLoopR" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#b1304c" />
                <stop offset="55%" stopColor="#821b31" />
                <stop offset="100%" stopColor="#54101f" />
              </linearGradient>
              <linearGradient id="introRibbonKnot" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#b83653" />
                <stop offset="100%" stopColor="#651325" />
              </linearGradient>
            </defs>
            {/* Trailing satin tails */}
            <path
              d="M102 52 C86 58, 70 66, 54 73 L66 60 C79 56, 91 52, 102 48 Z"
              fill="#6a1426"
            />
            <path
              d="M118 52 C134 58, 150 66, 166 73 L154 60 C141 56, 129 52, 118 48 Z"
              fill="#6a1426"
            />
            {/* Left & right satin loops */}
            <path
              d="M106 46 C72 10, 26 14, 34 42 C40 62, 82 58, 106 50 Z"
              fill="url(#introRibbonLoopL)"
            />
            <path
              d="M114 46 C148 10, 194 14, 186 42 C180 62, 138 58, 114 50 Z"
              fill="url(#introRibbonLoopR)"
            />
            {/* Inner satin fold shadows */}
            <path
              d="M103 48 C81 26, 52 28, 52 41 C52 50, 80 52, 103 49 Z"
              fill="#490c1a"
              opacity="0.48"
            />
            <path
              d="M117 48 C139 26, 168 28, 168 41 C168 50, 140 52, 117 49 Z"
              fill="#490c1a"
              opacity="0.48"
            />
            {/* Center satin knot */}
            <rect
              x="98"
              y="34"
              width="24"
              height="24"
              rx="8"
              fill="url(#introRibbonKnot)"
            />
          </svg>
        </div>

        {/* Closed Gift Box Lid */}
        <motion.div
          aria-hidden="true"
          className="relative z-20 -mx-2.5 h-[52px] rounded-t-[10px] rounded-b-[6px] border border-[#8e2239]/50"
          style={{
            background:
              'linear-gradient(180deg, #7f1b31 0%, #6a1426 58%, #540f1e 100%)',
            boxShadow:
              '0 10px 22px rgba(42, 18, 24, 0.28), inset 0 1px 0 rgba(255, 224, 214, 0.24)',
          }}
          animate={
            isCounting
              ? {
                  y: countdownValue <= 1 ? [0, -7, -2, -9, 0] : [0, -3, 0],
                }
              : { y: 0 }
          }
          transition={
            isCounting
              ? { duration: 0.45, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.3 }
          }
        >
          {/* Vertical satin ribbon crossing the lid */}
          <div
            className="mx-auto h-full w-11"
            style={{
              background:
                'linear-gradient(90deg, #74172b 0%, #9b2640 32%, #b13350 50%, #96233d 68%, #6d1528 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,235,228,0.28)',
            }}
          />
          {/* Luminous seam glow beneath lid during countdown */}
          {isCounting && (
            <motion.div
              className="absolute inset-x-3 -bottom-1 h-2 rounded-full blur-[3px]"
              style={{ backgroundColor: '#fbe1c4' }}
              animate={{ opacity: [0.35, 0.95, 0.45] }}
              transition={{ duration: 0.5, repeat: Infinity }}
            />
          )}
        </motion.div>

        {/* Closed Gift Box Front Body */}
        <div
          className="relative z-10 overflow-hidden rounded-b-[12px] border-x border-b border-[#8c2038]/40 px-5 pt-7 pb-7 sm:px-7 sm:pt-8 sm:pb-8"
          style={{
            background:
              'linear-gradient(160deg, #6f1629 0%, #5e1122 54%, #470c19 100%)',
            boxShadow:
              '0 28px 56px rgba(42, 18, 24, 0.28), inset 0 10px 18px rgba(24, 5, 10, 0.34)',
          }}
        >
          {/* Vertical & horizontal satin ribbons framing the box behind the paper card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 w-11 -translate-x-1/2"
            style={{
              background:
                'linear-gradient(90deg, #6d1528 0%, #92213b 35%, #a82c48 50%, #8d1f38 65%, #651224 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-10 -translate-y-1/2"
            style={{
              background:
                'linear-gradient(180deg, #6a1426 0%, #92213b 35%, #a62b46 50%, #8a1e37 65%, #611122 100%)',
              opacity: 0.9,
            }}
          />

          {/* Handmade Paper-Textured Surface attached to the front of the gift box */}
          <div
            data-testid="paper-surface"
            className="relative z-20 overflow-hidden rounded-[6px] border border-[#d6c2ae] px-5 py-6 sm:px-7 sm:py-7"
            style={{
              backgroundColor: '#f8f0e6',
              backgroundImage: `linear-gradient(rgba(255, 250, 244, 0.62), rgba(249, 240, 230, 0.7)), url("${PAPER_TEXTURE_URL}"), url("${PAPER_FALLBACK_GRAIN}")`,
              backgroundSize: '100% 100%, 118%, 240px 240px',
              backgroundPosition: 'center, center, top left',
              boxShadow:
                '0 14px 30px rgba(28, 7, 13, 0.36), 0 1px 0 rgba(255, 255, 255, 0.75) inset',
            }}
          >
            {/* Subtle corner linen tape / seal accents anchoring paper to gift box */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-2.5 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#5a1222]/45"
            />

            <AnimatePresence mode="wait">
              {phase === 'box' ? (
                <motion.div
                  key="auth-view"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12, scale: 0.98 }}
                  transition={{ duration: 0.35 }}
                >
                  <div className="mb-4 text-center">
                    <p
                      className="text-[11px] font-medium tracking-[0.22em] uppercase"
                      style={{ fontFamily: "'Jost', system-ui, sans-serif", color: '#6f5a58' }}
                    >
                      MEMORIVA
                    </p>
                    <h2
                      className="mt-1 text-3xl leading-tight font-medium"
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        color: '#2a1218',
                      }}
                    >
                      {authMode === 'signup' ? 'Open your gift box' : 'Welcome back'}
                    </h2>
                    <p
                      className="mt-1 text-sm italic"
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        color: '#6f5a58',
                        fontSize: '1.08rem',
                      }}
                    >
                      {authMode === 'signup'
                        ? 'Sign up on this card to begin your surprise.'
                        : 'Sign in on this card to unwrap your gift box.'}
                    </p>
                  </div>

                  {/* Clean Sign Up / Sign In switcher on the paper card */}
                  <div
                    role="tablist"
                    aria-label="Choose sign up or sign in"
                    className="mb-4 grid grid-cols-2 rounded-[40px] border border-[#cdb6a3] bg-[#fffaf5]/75 p-1"
                    style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authMode === 'signup'}
                      data-testid="auth-tab-signup"
                      onClick={() => switchAuthMode('signup')}
                      className={`cursor-pointer rounded-[40px] px-3 py-1.5 text-xs font-medium tracking-[0.04em] transition-colors ${
                        authMode === 'signup'
                          ? 'bg-[#5a1222] text-[#fbefe6]'
                          : 'text-[#5a1222] hover:bg-[#5a1222]/8'
                      }`}
                    >
                      Sign up
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authMode === 'signin'}
                      data-testid="auth-tab-signin"
                      onClick={() => switchAuthMode('signin')}
                      className={`cursor-pointer rounded-[40px] px-3 py-1.5 text-xs font-medium tracking-[0.04em] transition-colors ${
                        authMode === 'signin'
                          ? 'bg-[#5a1222] text-[#fbefe6]'
                          : 'text-[#5a1222] hover:bg-[#5a1222]/8'
                      }`}
                    >
                      Sign in
                    </button>
                  </div>

                  {noticeMessage && !errors.form && (
                    <div
                      role="status"
                      data-testid="auth-card-notice"
                      className="mb-3.5 rounded-[6px] border border-[#cdb6a3] bg-[#fffaf5]/85 px-3.5 py-2 text-center text-xs text-[#5a1222]"
                      style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
                    >
                      {noticeMessage}
                    </div>
                  )}

                  {errors.form && (
                    <div
                      role="alert"
                      className="mb-4 rounded-[6px] border border-[#8e2239]/35 bg-[#fff5f6] px-3.5 py-2.5 text-sm text-[#5a1222]"
                      style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
                    >
                      {errors.form}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
                    {authMode === 'signup' && (
                      <div>
                        <label
                          htmlFor="intro-name"
                          className="mb-1 block text-xs font-medium tracking-[0.06em] uppercase"
                          style={{ fontFamily: "'Jost', system-ui, sans-serif", color: '#2a1218' }}
                        >
                          Name
                        </label>
                        <input
                          id="intro-name"
                          name="name"
                          type="text"
                          autoComplete="name"
                          required
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                          }}
                          placeholder="Your name"
                          className="w-full rounded-[6px] border border-[#cdb6a3] bg-[#fffcf8]/92 px-3.5 py-2.5 text-[15px] text-[#2a1218] placeholder-[#8c7773] transition-colors focus:border-[#5a1222] focus:outline-none"
                          style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
                        />
                        {errors.name && (
                          <p
                            className="mt-1 text-xs text-[#7c192f]"
                            style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
                          >
                            {errors.name}
                          </p>
                        )}
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="intro-email"
                        className="mb-1 block text-xs font-medium tracking-[0.06em] uppercase"
                        style={{ fontFamily: "'Jost', system-ui, sans-serif", color: '#2a1218' }}
                      >
                        Email
                      </label>
                      <input
                        id="intro-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="you@example.com"
                        className="w-full rounded-[6px] border border-[#cdb6a3] bg-[#fffcf8]/92 px-3.5 py-2.5 text-[15px] text-[#2a1218] placeholder-[#8c7773] transition-colors focus:border-[#5a1222] focus:outline-none"
                        style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
                      />
                      {errors.email && (
                        <p
                          className="mt-1 text-xs text-[#7c192f]"
                          style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
                        >
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="intro-password"
                        className="mb-1 block text-xs font-medium tracking-[0.06em] uppercase"
                        style={{ fontFamily: "'Jost', system-ui, sans-serif", color: '#2a1218' }}
                      >
                        Password
                      </label>
                      <input
                        id="intro-password"
                        name="password"
                        type="password"
                        autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                        required
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errors.password) {
                            setErrors((prev) => ({ ...prev, password: undefined }));
                          }
                        }}
                        placeholder={
                          authMode === 'signup' ? 'At least 6 characters' : 'Your password'
                        }
                        className="w-full rounded-[6px] border border-[#cdb6a3] bg-[#fffcf8]/92 px-3.5 py-2.5 text-[15px] text-[#2a1218] placeholder-[#8c7773] transition-colors focus:border-[#5a1222] focus:outline-none"
                        style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
                      />
                      {errors.password && (
                        <p
                          className="mt-1 text-xs text-[#7c192f]"
                          style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
                        >
                          {errors.password}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-2 w-full cursor-pointer rounded-[40px] bg-[#5a1222] px-6 py-3 text-[15px] font-medium tracking-[0.02em] text-[#fbefe6] shadow-[0_8px_20px_rgba(90,18,34,0.22)] transition-transform duration-150 hover:bg-[#490d1b] active:scale-[0.98] disabled:cursor-wait disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5a1222]"
                      style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
                    >
                      {submitting
                        ? 'Preparing your gift box…'
                        : authMode === 'signup'
                          ? 'Sign up & unwrap'
                          : 'Sign in & unwrap'}
                    </button>
                  </form>
                </motion.div>
              ) : (
                <motion.div
                  key="countdown-view"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.06 }}
                  transition={{ duration: 0.25 }}
                  className="flex min-h-[304px] flex-col items-center justify-center py-4 text-center"
                  data-testid="countdown-surface"
                >
                  <p
                    className="text-xs font-semibold tracking-[0.2em] uppercase"
                    style={{ fontFamily: "'Jost', system-ui, sans-serif", color: '#5a1222' }}
                  >
                    Welcome, {visitorName || 'Friend'}
                  </p>
                  <p
                    className="mt-1.5 text-2xl font-medium italic"
                    style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      color: '#2a1218',
                    }}
                  >
                    Your gift box opens in
                  </p>

                  {/* Circular Countdown Seal on the Paper Card */}
                  <div className="relative my-5 flex h-34 w-34 items-center justify-center rounded-full bg-[#fffaf5]/65">
                    <svg
                      viewBox="0 0 120 120"
                      className="h-full w-full -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="60"
                        cy="60"
                        r="52"
                        fill="none"
                        stroke="rgba(90, 18, 34, 0.2)"
                        strokeWidth="4"
                      />
                      <motion.circle
                        cx="60"
                        cy="60"
                        r="52"
                        fill="none"
                        stroke="#5a1222"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        animate={{ strokeDashoffset: ringDashOffset }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                      />
                    </svg>

                    <AnimatePresence mode="popLayout">
                      <motion.span
                        key={countdownValue}
                        data-testid="countdown-number"
                        aria-live="assertive"
                        initial={{ scale: 0.65, opacity: 0, y: 8 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 1.38, opacity: 0, y: -8 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute text-6xl font-semibold tabular-nums"
                        style={{
                          fontFamily: "'Cormorant Garamond', Georgia, serif",
                          color: '#5a1222',
                        }}
                      >
                        {countdownValue}
                      </motion.span>
                    </AnimatePresence>
                  </div>

                  <p
                    className="text-sm font-medium"
                    style={{ fontFamily: "'Jost', system-ui, sans-serif", color: '#4a3034' }}
                  >
                    {countdownValue > 1
                      ? 'Untying your satin ribbon…'
                      : 'Get ready for your surprise…'}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
