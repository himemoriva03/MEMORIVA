import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  COUNTDOWN_START,
  isIntroCompletedWithProfile,
  nextCountdownValue,
  shouldRunIntroCeremony,
  type AuthCardMode,
  type IntroPhase,
} from '../../introRules';
import { getActiveSupabaseUser } from '../../lib/supabaseClient';
import { LoveBubblesStage } from './LoveBubblesStage';
import { GiftBoxAuthStage } from './GiftBoxAuthStage';
import { GiftBurstOverlay } from './GiftBurstOverlay';
import {
  INTRO_DONE_STORAGE_KEY,
  ORDER_DRAFT_STORAGE_KEY,
  PROFILE_STORAGE_KEY,
  parseStoredProfile,
  type VisitorProfile,
} from '../../profileRules';

interface IntroCeremonyProps {
  onProfileCreated?: (profile: VisitorProfile) => void;
}

const INTRO_DONE_KEY = INTRO_DONE_STORAGE_KEY;
const ORDER_DRAFT_KEY = ORDER_DRAFT_STORAGE_KEY;

function readIntroCompleted(): boolean {
  try {
    const doneFlag = window.localStorage.getItem(INTRO_DONE_KEY);
    const hasProfile =
      parseStoredProfile(window.localStorage.getItem(PROFILE_STORAGE_KEY)) !== null;
    return isIntroCompletedWithProfile(doneFlag, hasProfile);
  } catch {
    return false;
  }
}

function markIntroCompleted(name: string, email: string): void {
  try {
    window.localStorage.setItem(INTRO_DONE_KEY, '1');
    const rawDraft = window.localStorage.getItem(ORDER_DRAFT_KEY);
    const draft = rawDraft ? (JSON.parse(rawDraft) as Record<string, string>) : {};
    if (name && !draft.name) draft.name = name;
    if (email && !draft.contact) draft.contact = email;
    window.localStorage.setItem(ORDER_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage errors in private browsing modes
  }

  // Warmly pre-fill storefront & box-page order fields if currently blank
  try {
    const nameIds = ['order-name', 'bp-name'];
    const contactIds = ['order-contact', 'bp-contact'];
    for (const id of nameIds) {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (el && !el.value && name) el.value = name;
    }
    for (const id of contactIds) {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (el && !el.value && email) el.value = email;
    }
  } catch {
    // Ignore DOM access issues
  }
}

export const IntroCeremony: React.FC<IntroCeremonyProps> = ({ onProfileCreated }) => {
  const [phase, setPhase] = useState<IntroPhase>(() => {
    if (typeof window === 'undefined') return 'done';
    const shouldRun = shouldRunIntroCeremony({
      search: window.location.search,
      hasCompletedBefore: readIntroCompleted(),
      isAuthenticated: false,
    });
    return shouldRun ? 'bubbles' : 'done';
  });

  const [countdownValue, setCountdownValue] = useState<number>(COUNTDOWN_START);
  const [visitorName, setVisitorName] = useState<string>('');
  const [authCardMode, setAuthCardMode] = useState<AuthCardMode>('signup');
  const [authNotice, setAuthNotice] = useState<string>('');
  const visitorEmailRef = useRef<string>('');

  // Check active Supabase session on mount; skip intro if returning signed-in visitor (unless replayIntro=1)
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search || '');
    if (params.get('replayIntro') === '1' || params.get('autostart') === '1') {
      return;
    }

    getActiveSupabaseUser().then((user) => {
      if (!active || !user) return;
      const run = shouldRunIntroCeremony({
        search: window.location.search,
        hasCompletedBefore: readIntroCompleted(),
        isAuthenticated: true,
      });
      if (!run) {
        setPhase('done');
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // Listen for footer "Replay welcome" and Profile "Sign out" -> open gift box auth card
  useEffect(() => {
    const handleReplay = () => {
      setVisitorName('');
      visitorEmailRef.current = '';
      setAuthCardMode('signup');
      setAuthNotice('');
      setCountdownValue(COUNTDOWN_START);
      setPhase('bubbles');
    };
    const handleOpenBoxAuth = (event: Event) => {
      const custom = event as CustomEvent<{ mode?: AuthCardMode; notice?: string }>;
      setVisitorName('');
      visitorEmailRef.current = '';
      setAuthCardMode(custom.detail?.mode || 'signin');
      setAuthNotice(custom.detail?.notice || '');
      setCountdownValue(COUNTDOWN_START);
      setPhase('box');
    };
    window.addEventListener('memoriva:replay-intro', handleReplay);
    window.addEventListener('memoriva:open-box-auth', handleOpenBoxAuth);
    return () => {
      window.removeEventListener('memoriva:replay-intro', handleReplay);
      window.removeEventListener('memoriva:open-box-auth', handleOpenBoxAuth);
    };
  }, []);

  // Lock page scroll while overlay ceremony is active
  useEffect(() => {
    if (phase === 'done' || phase === 'idle') {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [phase]);

  // 5 -> 4 -> 3 -> 2 -> 1 -> 0 countdown timer on the gift box paper surface
  useEffect(() => {
    if (phase !== 'countdown') return;

    if (countdownValue <= 0) {
      const burstTimer = window.setTimeout(() => {
        setPhase('burst');
      }, 360);
      return () => window.clearTimeout(burstTimer);
    }

    const tickTimer = window.setTimeout(() => {
      setCountdownValue((current) => nextCountdownValue(current).next);
    }, 1000);

    return () => window.clearTimeout(tickTimer);
  }, [phase, countdownValue]);

  // Dramatic gift burst duration -> smooth reveal into MEMORIVA landing page
  useEffect(() => {
    if (phase !== 'burst') return;
    markIntroCompleted(visitorName, visitorEmailRef.current);

    const finishTimer = window.setTimeout(() => {
      setPhase('done');
      window.dispatchEvent(new CustomEvent('memoriva:intro-done'));
    }, 2400);

    return () => window.clearTimeout(finishTimer);
  }, [phase, visitorName]);

  const handleBubblesComplete = useCallback(() => {
    setPhase((prev) => (prev === 'bubbles' ? 'box' : prev));
  }, []);

  const handleAuthSuccess = useCallback(
    (name: string, email: string, mode: 'supabase' | 'local-fallback') => {
      setVisitorName(name);
      visitorEmailRef.current = email;
      setAuthNotice('');
      onProfileCreated?.({
        name,
        email,
        mode,
        joinedAt: new Date().toISOString(),
      });
      setCountdownValue(COUNTDOWN_START);
      setPhase('countdown');
    },
    [onProfileCreated]
  );

  if (phase === 'done' || phase === 'idle') {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[1000]"
      style={{
        backgroundColor: phase === 'burst' ? 'transparent' : '#f6ede4',
      }}
      data-intro-phase={phase}
      role="dialog"
      aria-modal="true"
      aria-label="MEMORIVA welcome experience"
    >
      <AnimatePresence mode="sync">
        {phase === 'bubbles' && (
          <LoveBubblesStage key="bubbles" onComplete={handleBubblesComplete} />
        )}

        {(phase === 'box' || phase === 'countdown') && (
          <GiftBoxAuthStage
            key="box-stage"
            phase={phase}
            initialAuthMode={authCardMode}
            noticeMessage={authNotice}
            countdownValue={countdownValue}
            visitorName={visitorName}
            onAuthSuccess={handleAuthSuccess}
          />
        )}

        {phase === 'burst' && (
          <GiftBurstOverlay key="burst-stage" visitorName={visitorName} />
        )}
      </AnimatePresence>
    </div>
  );
};
