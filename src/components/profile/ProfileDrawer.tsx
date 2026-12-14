import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Gift, LogOut, Pencil, Sparkles, User, X } from 'lucide-react';
import {
  ORDER_DRAFT_STORAGE_KEY,
  formatJoinedDate,
  formatSavedDraftSummary,
  getInitials,
  validateProfileName,
  type OrderDraftSummary,
  type VisitorProfile,
} from '../../profileRules';
import {
  signInVisitor,
  signOutVisitor,
  updateVisitorProfileName,
} from '../../lib/supabaseClient';
import { USER_SCHEMA_LIMITS } from '../../introRules';

interface ProfileDrawerProps {
  profile: VisitorProfile | null;
  onProfileUpdate: (profile: VisitorProfile) => void;
  onSignOut: () => void;
  onReplayWelcome: () => void;
  onOpenGiftBoxSignUp: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const ProfileDrawer: React.FC<ProfileDrawerProps> = ({
  profile,
  onProfileUpdate,
  onSignOut,
  onReplayWelcome,
  onOpenGiftBoxSignUp,
}) => {
  const [open, setOpen] = useState(false);
  const [slotEl, setSlotEl] = useState<HTMLElement | null>(null);
  const [draftSummary, setDraftSummary] = useState<OrderDraftSummary | null>(null);

  // Edit name state
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [nameError, setNameError] = useState('');
  const [savingName, setSavingName] = useState(false);

  // Sign-out & notice state
  const [signingOut, setSigningOut] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  // Guest sign-in form state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signInError, setSignInError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    setSlotEl(document.getElementById('header-profile-slot'));
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Refresh saved order draft summary whenever drawer opens
  useEffect(() => {
    if (!open) return;
    try {
      const raw = window.localStorage.getItem(ORDER_DRAFT_STORAGE_KEY);
      setDraftSummary(formatSavedDraftSummary(raw));
    } catch {
      setDraftSummary(null);
    }
    if (profile) {
      setNameInput(profile.name);
    }
  }, [open, profile]);

  // Escape key closes drawer
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const handleSaveName = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profile || savingName) return;

    const check = validateProfileName(nameInput);
    if (!check.valid) {
      setNameError(check.error || 'Please enter your name.');
      return;
    }

    setNameError('');
    setSavingName(true);
    const res = await updateVisitorProfileName(check.sanitized);
    if (!mountedRef.current) return;
    setSavingName(false);

    if (!res.ok) {
      setNameError(res.errorMessage || 'Could not update your name right now.');
      return;
    }

    const updated: VisitorProfile = {
      ...profile,
      name: res.name,
    };
    onProfileUpdate(updated);
    setEditingName(false);
    setStatusNotice('Your name has been updated.');
  };

  const handleSignOutClick = async () => {
    if (signingOut) return;
    setSigningOut(true);
    await signOutVisitor();
    if (!mountedRef.current) return;
    setSigningOut(false);
    setEditingName(false);
    setNameError('');
    setSignInError('');
    setStatusNotice('You have signed out.');
    onSignOut();
  };

  const handleGuestSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (signingIn) return;

    const cleanEmail = signInEmail.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      setSignInError('Please enter a valid email address.');
      return;
    }
    if (signInPassword.length < USER_SCHEMA_LIMITS.passwordMin) {
      setSignInError('Password must be at least 6 characters.');
      return;
    }

    setSignInError('');
    setStatusNotice('');
    setSigningIn(true);
    const result = await signInVisitor(cleanEmail, signInPassword);
    if (!mountedRef.current) return;
    setSigningIn(false);

    if (!result.ok) {
      setSignInError(result.errorMessage || 'Could not sign in. Please try again.');
      return;
    }

    onProfileUpdate({
      name: result.name,
      email: result.email,
      mode: result.mode,
      joinedAt: new Date().toISOString(),
    });
    setSignInEmail('');
    setSignInPassword('');
    setStatusNotice('Welcome back to MEMORIVA.');
  };

  const handleContinueOrder = () => {
    setOpen(false);
    const orderEl = document.getElementById('order');
    if (orderEl) {
      orderEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.location.hash = '#order';
    }
  };

  const initials = getInitials(profile?.name, profile?.email);

  const triggerButton = (
    <button
      type="button"
      onClick={() => {
        setStatusNotice('');
        setOpen(true);
      }}
      data-testid="profile-trigger"
      aria-label={profile ? `Open profile for ${profile.name}` : 'Open profile and sign in'}
      aria-haspopup="dialog"
      aria-expanded={open}
      className="inline-flex h-[42px] cursor-pointer items-center gap-2 rounded-[40px] border px-2.5 text-[14px] font-medium transition-colors sm:px-3.5 focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{
        fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
        backgroundColor: 'var(--surface, #fffaf5)',
        borderColor: 'var(--line, #d9c3b3)',
        color: 'var(--ink, #2a1218)',
      }}
    >
      {profile ? (
        <>
          <span
            aria-hidden="true"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tracking-wide"
            style={{
              backgroundColor: 'var(--wine, #5a1222)',
              color: 'var(--text-on-wine, #fbefe6)',
            }}
          >
            {initials}
          </span>
          <span className="hidden max-w-[110px] truncate sm:inline">{profile.name}</span>
        </>
      ) : (
        <>
          <User className="h-4 w-4 shrink-0" aria-hidden="true" style={{ color: 'var(--wine, #5a1222)' }} />
          <span className="hidden sm:inline">Sign in</span>
        </>
      )}
    </button>
  );

  return (
    <>
      {slotEl ? createPortal(triggerButton, slotEl) : null}

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[950] flex justify-end" data-testid="profile-drawer-backdrop">
            {/* Soft warm backdrop */}
            <motion.div
              aria-hidden="true"
              className="fixed inset-0 bg-[#2a1218]/40 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setOpen(false)}
            />

            {/* Editorial Profile Drawer */}
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Your MEMORIVA profile"
              data-testid="profile-drawer"
              className="relative z-10 flex h-full w-full max-w-[400px] flex-col overflow-y-auto border-l px-6 py-6 shadow-2xl"
              style={{
                backgroundColor: 'var(--surface, #fffaf5)',
                borderColor: 'var(--line, #d9c3b3)',
                color: 'var(--ink, #2a1218)',
                paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
              }}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Drawer Header */}
              <div
                className="flex items-center justify-between border-b pb-4"
                style={{ borderColor: 'var(--line, #d9c3b3)' }}
              >
                <div>
                  <p
                    className="text-[11px] font-medium tracking-[0.2em] uppercase"
                    style={{
                      fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                      color: 'var(--muted, #6f5a58)',
                    }}
                  >
                    MEMORIVA
                  </p>
                  <h2
                    className="mt-0.5 text-[28px] leading-tight font-medium"
                    style={{
                      fontFamily: 'var(--font-display, "Cormorant Garamond", Georgia, serif)',
                      color: 'var(--ink, #2a1218)',
                    }}
                  >
                    Your profile
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close profile panel"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-colors"
                  style={{
                    borderColor: 'var(--line, #d9c3b3)',
                    color: 'var(--ink, #2a1218)',
                    backgroundColor: 'var(--bg, #f6ede4)',
                  }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {statusNotice && (
                <div
                  role="status"
                  data-testid="profile-status-notice"
                  className="mt-4 rounded-[6px] border px-3.5 py-2.5 text-sm"
                  style={{
                    fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                    backgroundColor: 'var(--bg, #f6ede4)',
                    borderColor: 'var(--line, #d9c3b3)',
                    color: 'var(--wine, #5a1222)',
                  }}
                >
                  {statusNotice}
                </div>
              )}

              {profile ? (
                <div className="mt-6 flex flex-1 flex-col gap-5">
                  {/* Visitor Identity Card */}
                  <div
                    className="rounded-[6px] border p-5"
                    style={{
                      backgroundColor: 'var(--bg, #f6ede4)',
                      borderColor: 'var(--line, #d9c3b3)',
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <div
                        aria-hidden="true"
                        className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full text-xl font-semibold"
                        style={{
                          fontFamily: 'var(--font-display, "Cormorant Garamond", Georgia, serif)',
                          backgroundColor: 'var(--wine, #5a1222)',
                          color: 'var(--text-on-wine, #fbefe6)',
                        }}
                      >
                        {initials}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          data-testid="profile-display-name"
                          className="truncate text-[22px] leading-snug font-medium"
                          style={{
                            fontFamily: 'var(--font-display, "Cormorant Garamond", Georgia, serif)',
                            color: 'var(--ink, #2a1218)',
                          }}
                        >
                          {profile.name}
                        </p>
                        <p
                          data-testid="profile-display-email"
                          className="truncate text-sm"
                          style={{
                            fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                            color: 'var(--muted, #6f5a58)',
                          }}
                        >
                          {profile.email}
                        </p>
                        <p
                          className="mt-1.5 text-xs"
                          style={{
                            fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                            color: 'var(--muted, #6f5a58)',
                          }}
                        >
                          Member since {formatJoinedDate(profile.joinedAt)}
                        </p>
                      </div>
                    </div>

                    {!editingName ? (
                      <button
                        type="button"
                        onClick={() => {
                          setNameInput(profile.name);
                          setNameError('');
                          setStatusNotice('');
                          setEditingName(true);
                        }}
                        className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium underline underline-offset-4"
                        style={{
                          fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                          color: 'var(--wine, #5a1222)',
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit name</span>
                      </button>
                    ) : (
                      <form onSubmit={handleSaveName} noValidate className="mt-4 space-y-3">
                        <div>
                          <label
                            htmlFor="profile-edit-name"
                            className="mb-1 block text-xs font-medium tracking-[0.06em] uppercase"
                            style={{
                              fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                              color: 'var(--ink, #2a1218)',
                            }}
                          >
                            Display name
                          </label>
                          <input
                            id="profile-edit-name"
                            type="text"
                            value={nameInput}
                            onChange={(e) => {
                              setNameInput(e.target.value);
                              if (nameError) setNameError('');
                            }}
                            className="w-full rounded-[6px] border px-3 py-2 text-[15px] focus:outline-none"
                            style={{
                              fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                              backgroundColor: 'var(--surface, #fffaf5)',
                              borderColor: 'var(--line, #d9c3b3)',
                              color: 'var(--ink, #2a1218)',
                            }}
                          />
                          {nameError && (
                            <p
                              className="mt-1 text-xs"
                              style={{
                                fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                                color: 'var(--wine, #5a1222)',
                              }}
                            >
                              {nameError}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="submit"
                            disabled={savingName}
                            className="cursor-pointer rounded-[40px] px-4 py-2 text-sm font-medium disabled:opacity-70"
                            style={{
                              fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                              backgroundColor: 'var(--wine, #5a1222)',
                              color: 'var(--text-on-wine, #fbefe6)',
                            }}
                          >
                            {savingName ? 'Saving…' : 'Save name'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingName(false);
                              setNameError('');
                            }}
                            className="cursor-pointer rounded-[40px] border px-4 py-2 text-sm font-medium"
                            style={{
                              fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                              borderColor: 'var(--line, #d9c3b3)',
                              color: 'var(--ink, #2a1218)',
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>

                  {/* Saved Order Draft Card */}
                  <div
                    className="rounded-[6px] border p-5"
                    style={{
                      backgroundColor: 'var(--surface, #fffaf5)',
                      borderColor: 'var(--line, #d9c3b3)',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <Gift className="h-4 w-4" aria-hidden="true" style={{ color: 'var(--wine, #5a1222)' }} />
                      <h3
                        className="text-xl font-medium"
                        style={{
                          fontFamily: 'var(--font-display, "Cormorant Garamond", Georgia, serif)',
                          color: 'var(--ink, #2a1218)',
                        }}
                      >
                        Your gift box draft
                      </h3>
                    </div>

                    {draftSummary ? (
                      <p
                        className="mt-2 text-sm leading-relaxed"
                        style={{
                          fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                          color: 'var(--muted, #6f5a58)',
                        }}
                      >
                        {[
                          draftSummary.box ? `${draftSummary.box} box` : null,
                          draftSummary.occasion || null,
                          draftSummary.city || null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    ) : (
                      <p
                        className="mt-2 text-sm leading-relaxed"
                        style={{
                          fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                          color: 'var(--muted, #6f5a58)',
                        }}
                      >
                        Your name and email are ready in the order form whenever you choose a box.
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleContinueOrder}
                      className="mt-4 w-full cursor-pointer rounded-[40px] px-5 py-2.5 text-sm font-medium"
                      style={{
                        fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                        backgroundColor: 'var(--wine, #5a1222)',
                        color: 'var(--text-on-wine, #fbefe6)',
                      }}
                    >
                      {draftSummary ? 'Continue your order' : 'Prepare an order'}
                    </button>
                  </div>

                  {/* Quiet utility actions & Sign-Out footer */}
                  <div
                    className="mt-auto space-y-3 border-t pt-5"
                    style={{ borderColor: 'var(--line, #d9c3b3)' }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onReplayWelcome();
                      }}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[40px] border px-5 py-2.5 text-sm font-medium transition-colors"
                      style={{
                        fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                        borderColor: 'var(--line, #d9c3b3)',
                        color: 'var(--ink, #2a1218)',
                        backgroundColor: 'var(--bg, #f6ede4)',
                      }}
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" style={{ color: 'var(--wine, #5a1222)' }} />
                      <span>Replay gift box welcome</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSignOutClick}
                      disabled={signingOut}
                      data-testid="sign-out-button"
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[40px] border px-5 py-2.5 text-sm font-medium transition-colors disabled:opacity-70"
                      style={{
                        fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                        borderColor: 'var(--wine, #5a1222)',
                        color: 'var(--wine, #5a1222)',
                        backgroundColor: 'transparent',
                      }}
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex flex-1 flex-col gap-5" data-testid="profile-guest-view">
                  <div
                    className="rounded-[6px] border p-5"
                    style={{
                      backgroundColor: 'var(--bg, #f6ede4)',
                      borderColor: 'var(--line, #d9c3b3)',
                    }}
                  >
                    <p
                      className="text-xl italic"
                      style={{
                        fontFamily: 'var(--font-display, "Cormorant Garamond", Georgia, serif)',
                        color: 'var(--ink, #2a1218)',
                      }}
                    >
                      Keep your story close.
                    </p>
                    <p
                      className="mt-1.5 text-sm leading-relaxed"
                      style={{
                        fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                        color: 'var(--muted, #6f5a58)',
                      }}
                    >
                      Sign in with your email and password, or create a new profile on the gift box card.
                    </p>

                    {signInError && (
                      <div
                        role="alert"
                        className="mt-4 rounded-[6px] border px-3.5 py-2.5 text-xs"
                        style={{
                          fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                          borderColor: 'var(--wine, #5a1222)',
                          color: 'var(--wine, #5a1222)',
                          backgroundColor: 'var(--surface, #fffaf5)',
                        }}
                      >
                        {signInError}
                      </div>
                    )}

                    <form onSubmit={handleGuestSignIn} noValidate className="mt-4 space-y-3.5">
                      <div>
                        <label
                          htmlFor="profile-signin-email"
                          className="mb-1 block text-xs font-medium tracking-[0.06em] uppercase"
                          style={{
                            fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                            color: 'var(--ink, #2a1218)',
                          }}
                        >
                          Email
                        </label>
                        <input
                          id="profile-signin-email"
                          type="email"
                          autoComplete="email"
                          required
                          value={signInEmail}
                          onChange={(e) => {
                            setSignInEmail(e.target.value);
                            if (signInError) setSignInError('');
                          }}
                          placeholder="you@example.com"
                          className="w-full rounded-[6px] border px-3.5 py-2.5 text-[15px] focus:outline-none"
                          style={{
                            fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                            backgroundColor: 'var(--surface, #fffaf5)',
                            borderColor: 'var(--line, #d9c3b3)',
                            color: 'var(--ink, #2a1218)',
                          }}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="profile-signin-password"
                          className="mb-1 block text-xs font-medium tracking-[0.06em] uppercase"
                          style={{
                            fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                            color: 'var(--ink, #2a1218)',
                          }}
                        >
                          Password
                        </label>
                        <input
                          id="profile-signin-password"
                          type="password"
                          autoComplete="current-password"
                          required
                          value={signInPassword}
                          onChange={(e) => {
                            setSignInPassword(e.target.value);
                            if (signInError) setSignInError('');
                          }}
                          placeholder="Your password"
                          className="w-full rounded-[6px] border px-3.5 py-2.5 text-[15px] focus:outline-none"
                          style={{
                            fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                            backgroundColor: 'var(--surface, #fffaf5)',
                            borderColor: 'var(--line, #d9c3b3)',
                            color: 'var(--ink, #2a1218)',
                          }}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={signingIn}
                        className="w-full cursor-pointer rounded-[40px] px-5 py-2.5 text-sm font-medium disabled:opacity-70"
                        style={{
                          fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                          backgroundColor: 'var(--wine, #5a1222)',
                          color: 'var(--text-on-wine, #fbefe6)',
                        }}
                      >
                        {signingIn ? 'Signing in…' : 'Sign in'}
                      </button>
                    </form>
                  </div>

                  <div className="mt-auto border-t pt-5" style={{ borderColor: 'var(--line, #d9c3b3)' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onOpenGiftBoxSignUp();
                      }}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[40px] border px-5 py-2.5 text-sm font-medium"
                      style={{
                        fontFamily: 'var(--font-body, "Jost", system-ui, sans-serif)',
                        borderColor: 'var(--wine, #5a1222)',
                        color: 'var(--wine, #5a1222)',
                        backgroundColor: 'transparent',
                      }}
                    >
                      <Gift className="h-4 w-4" aria-hidden="true" />
                      <span>Sign up on the gift box</span>
                    </button>
                  </div>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
