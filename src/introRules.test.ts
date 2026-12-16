import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COUNTDOWN_START,
  createBurstGifts,
  generateLoveBubbles,
  isIntroCompletedWithProfile,
  mapSupabaseAuthError,
  nextCountdownValue,
  shouldRunIntroCeremony,
  validateSignInForm,
  validateSignUpForm,
} from './introRules';

test('validateSignUpForm rejects missing or invalid Name, Email, and Password', () => {
  const empty = validateSignUpForm({ name: '   ', email: 'not-an-email', password: '123' });
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.name);
  assert.ok(empty.errors.email);
  assert.ok(empty.errors.password);
});

test('validateSignUpForm accepts valid input and normalizes name and email', () => {
  const res = validateSignUpForm({
    name: '  Aarav Sen  ',
    email: '  Aarav.Sen@Example.com ',
    password: 'strongPassword123',
  });
  assert.equal(res.valid, true);
  assert.deepEqual(res.errors, {});
  assert.equal(res.sanitized.name, 'Aarav Sen');
  assert.equal(res.sanitized.email, 'aarav.sen@example.com');
});

test('validateSignInForm validates email and password cleanly', () => {
  const invalid = validateSignInForm({ email: 'bad-email', password: '123' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.password);

  const valid = validateSignInForm({ email: '  Meera@Example.com ', password: 'secretPassword' });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
  assert.equal(valid.sanitized.email, 'meera@example.com');
});

test('shouldRunIntroCeremony runs for first-time visitors and respects autostart & replayIntro', () => {
  assert.equal(
    shouldRunIntroCeremony({ search: '', hasCompletedBefore: false, isAuthenticated: false }),
    true
  );
  assert.equal(
    shouldRunIntroCeremony({ search: '', hasCompletedBefore: true, isAuthenticated: false }),
    false
  );
  assert.equal(
    shouldRunIntroCeremony({ search: '', hasCompletedBefore: false, isAuthenticated: true }),
    false
  );
  assert.equal(
    shouldRunIntroCeremony({ search: '?autostart=1', hasCompletedBefore: false, isAuthenticated: false }),
    false
  );
  assert.equal(
    shouldRunIntroCeremony({ search: '?replayIntro=1', hasCompletedBefore: true, isAuthenticated: true }),
    true
  );
});

test('isIntroCompletedWithProfile requires both done flag and a valid stored profile', () => {
  assert.equal(isIntroCompletedWithProfile('1', false), false);
  assert.equal(isIntroCompletedWithProfile(null, true), false);
  assert.equal(isIntroCompletedWithProfile('1', true), true);
});

test('mapSupabaseAuthError formats rate limit and unconfirmed email clearly', () => {
  assert.match(
    mapSupabaseAuthError('email rate limit exceeded', 429, 'signup'),
    /Too many sign-up emails/i
  );
  assert.match(
    mapSupabaseAuthError('Email not confirmed', 400, 'signin'),
    /confirmation link/i
  );
  assert.match(
    mapSupabaseAuthError('Invalid login credentials', 400, 'signin'),
    /Incorrect email or password/i
  );
});

test('nextCountdownValue counts down cleanly from 5 to 0', () => {
  let value = COUNTDOWN_START;
  const sequence: number[] = [value];
  let finished = false;

  while (!finished) {
    const step = nextCountdownValue(value);
    value = step.next;
    finished = step.finished;
    sequence.push(value);
  }

  assert.deepEqual(sequence, [5, 4, 3, 2, 1, 0]);
});

test('generateLoveBubbles creates tappable bubbles distributed across the viewport', () => {
  const bubbles = generateLoveBubbles(16);
  assert.equal(bubbles.length, 16);
  for (const b of bubbles) {
    assert.ok(b.xPercent >= 7 && b.xPercent <= 93, `xPercent out of bounds: ${b.xPercent}`);
    assert.ok(b.sizePx >= 56, `Bubble tap target too small: ${b.sizePx}`);
  }
});

test('createBurstGifts generates diverse celebratory items radiating across the upper fan', () => {
  const items = createBurstGifts(36);
  assert.equal(items.length, 36);
  const kinds = new Set(items.map((item) => item.kind));
  assert.ok(kinds.size >= 6, 'Expected diverse celebratory gift types');
  assert.ok(items.every((item) => item.velocityPx >= 200));
});
