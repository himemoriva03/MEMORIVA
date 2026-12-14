import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatSavedDraftSummary,
  getInitials,
  parseStoredProfile,
  validateProfileName,
} from './profileRules';

test('getInitials returns clean uppercase monogram from name or email', () => {
  assert.equal(getInitials('Aarav Sen', 'aarav@example.com'), 'AS');
  assert.equal(getInitials('Meera', 'meera@example.com'), 'ME');
  assert.equal(getInitials('   ', 'priya@example.com'), 'P');
  assert.equal(getInitials('', ''), 'M');
});

test('validateProfileName rejects blank names and trims valid names', () => {
  const empty = validateProfileName('   ');
  assert.equal(empty.valid, false);
  assert.ok(empty.error);

  const ok = validateProfileName('  Aarav Sen  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized, 'Aarav Sen');
  assert.equal(ok.error, undefined);
});

test('parseStoredProfile parses valid profile JSON and ignores malformed data', () => {
  assert.equal(parseStoredProfile(null), null);
  assert.equal(parseStoredProfile('{bad json'), null);
  assert.equal(parseStoredProfile(JSON.stringify({ name: 'OnlyName' })), null);

  const parsed = parseStoredProfile(
    JSON.stringify({
      name: '  Aarav ',
      email: ' Aarav@Example.com ',
      mode: 'supabase',
      joinedAt: '2026-12-14T10:00:00.000Z',
    })
  );
  assert.ok(parsed);
  assert.equal(parsed.name, 'Aarav');
  assert.equal(parsed.email, 'aarav@example.com');
  assert.equal(parsed.mode, 'supabase');
});

test('formatSavedDraftSummary extracts active draft fields safely', () => {
  assert.equal(formatSavedDraftSummary(null), null);
  assert.equal(formatSavedDraftSummary('{}'), null);
  assert.deepEqual(
    formatSavedDraftSummary(
      JSON.stringify({ box: 'Luxury', occasion: 'Anniversary', city: 'Kolkata' })
    ),
    { box: 'Luxury', occasion: 'Anniversary', city: 'Kolkata' }
  );
});
