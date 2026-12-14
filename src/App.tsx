/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { IntroCeremony } from './components/intro/IntroCeremony';
import { ProfileDrawer } from './components/profile/ProfileDrawer';
import {
  INTRO_DONE_STORAGE_KEY,
  ORDER_DRAFT_STORAGE_KEY,
  PROFILE_STORAGE_KEY,
  parseStoredProfile,
  type VisitorProfile,
} from './profileRules';
import { getActiveVisitorProfile, supabase } from './lib/supabaseClient';

function readStoredProfile(): VisitorProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseStoredProfile(window.localStorage.getItem(PROFILE_STORAGE_KEY));
  } catch {
    return null;
  }
}

function saveProfileAndSyncForms(profile: VisitorProfile): void {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    window.localStorage.setItem(INTRO_DONE_STORAGE_KEY, '1');
    const rawDraft = window.localStorage.getItem(ORDER_DRAFT_STORAGE_KEY);
    const draft = rawDraft ? (JSON.parse(rawDraft) as Record<string, string>) : {};
    if (profile.name) draft.name = profile.name;
    if (profile.email && !draft.contact) draft.contact = profile.email;
    window.localStorage.setItem(ORDER_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore private browsing storage restrictions
  }

  try {
    for (const id of ['order-name', 'bp-name']) {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (el && profile.name) el.value = profile.name;
    }
    for (const id of ['order-contact', 'bp-contact']) {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (el && !el.value && profile.email) el.value = profile.email;
    }
  } catch {
    // Ignore DOM access issues
  }
}

function clearProfileStorage(): void {
  try {
    window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    window.localStorage.removeItem(INTRO_DONE_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
}

export default function App() {
  const [profile, setProfile] = useState<VisitorProfile | null>(() => readStoredProfile());

  // Hydrate from active Supabase session on mount and listen for auth changes
  useEffect(() => {
    let active = true;

    getActiveVisitorProfile().then((remoteProfile) => {
      if (!active || !remoteProfile) return;
      setProfile(remoteProfile);
      saveProfileAndSyncForms(remoteProfile);
    });

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') {
        clearProfileStorage();
        setProfile(null);
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        getActiveVisitorProfile().then((remoteProfile) => {
          if (!active || !remoteProfile) return;
          setProfile(remoteProfile);
          saveProfileAndSyncForms(remoteProfile);
        });
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleProfileUpdate = useCallback((nextProfile: VisitorProfile) => {
    setProfile(nextProfile);
    saveProfileAndSyncForms(nextProfile);
  }, []);

  const handleSignOut = useCallback(() => {
    clearProfileStorage();
    setProfile(null);
    window.dispatchEvent(
      new CustomEvent('memoriva:open-box-auth', {
        detail: {
          mode: 'signin',
          notice: 'You have signed out. Sign in or sign up to open your gift box.',
        },
      })
    );
  }, []);

  const handleReplayWelcome = useCallback(() => {
    window.dispatchEvent(new CustomEvent('memoriva:replay-intro'));
  }, []);

  return (
    <>
      <IntroCeremony onProfileCreated={handleProfileUpdate} />
      <ProfileDrawer
        profile={profile}
        onProfileUpdate={handleProfileUpdate}
        onSignOut={handleSignOut}
        onReplayWelcome={handleReplayWelcome}
      />
    </>
  );
}
