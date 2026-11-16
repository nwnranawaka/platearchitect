// ─────────────────────────────────────────────────────────────
// AUDIT 2026-11 Phase 9 — CAMPAIGN WINDOW BOUNDARIES (hermetic).
// The founder flash is live ONLY inside [startsAt, endsAt) with
// seats remaining; cockpit (ScarcityState) overrides beat env
// vars per boundary; expiry is fail-closed at checkout truth.
// ─────────────────────────────────────────────────────────────
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeStubDb, buildServerLib } from './helpers/server-lib.mjs';

const HOUR = 3_600_000;

test('window boundaries: scheduled → live → expired, all fail-closed outside [start,end)', async () => {
  const db = makeStubDb();
  db.scarcityState.findUnique = async () => ({
    launchStartsAt: new Date(Date.now() + 2 * HOUR).toISOString(),
    launchEndsAt: new Date(Date.now() + HOUR).toISOString(), // end BEFORE start → invalid-ish window still fails closed
  });
  delete process.env.LAUNCH_STARTS_AT;
  delete process.env.LAUNCH_ENDS_AT;
  const { scarcity } = await buildServerLib();
  let state = await scarcity.launchOfferState();
  // end in the past relative to start logic: now < startsAt → scheduled needs endsAt too; here endsAt < startsAt
  assert.equal(state.live, false, 'no live state without a sane window');

  // sane scheduled window
  db.scarcityState.findUnique = async () => ({
    launchStartsAt: new Date(Date.now() + 2 * HOUR).toISOString(),
    launchEndsAt: new Date(Date.now() + 50 * HOUR).toISOString(),
  });
  state = await scarcity.launchOfferState();
  assert.equal(state.scheduled, true, 'startsAt in the future → scheduled');
  assert.equal(state.live, false, 'scheduled ≠ live');

  // live window
  db.scarcityState.findUnique = async () => ({
    launchStartsAt: new Date(Date.now() - HOUR).toISOString(),
    launchEndsAt: new Date(Date.now() + 47 * HOUR).toISOString(),
  });
  state = await scarcity.launchOfferState();
  assert.equal(state.live, true, 'inside [start,end) with seats → live');

  // expired
  db.scarcityState.findUnique = async () => ({
    launchStartsAt: new Date(Date.now() - 49 * HOUR).toISOString(),
    launchEndsAt: new Date(Date.now() - HOUR).toISOString(),
  });
  state = await scarcity.launchOfferState();
  assert.equal(state.live, false);
  assert.equal(state.scheduled, false);
});

test('sold-out pool is not live even inside the window', async () => {
  const db = makeStubDb();
  db.scarcityState.findUnique = async () => ({
    launchStartsAt: new Date(Date.now() - HOUR).toISOString(),
    launchEndsAt: new Date(Date.now() + HOUR).toISOString(),
  });
  db.payment.count = async () => 500; // all 500 founder seats claimed
  const { scarcity } = await buildServerLib();
  const state = await scarcity.launchOfferState();
  assert.equal(state.live, false, '500/500 seats → not live');
  assert.equal(state.seatsLeft, 0);
});

test('env vars are the fallback when no cockpit override exists', async () => {
  makeStubDb(); // scarcityState.findUnique → null
  process.env.LAUNCH_STARTS_AT = new Date(Date.now() - 2 * HOUR).toISOString();
  process.env.LAUNCH_ENDS_AT = new Date(Date.now() + 46 * HOUR).toISOString();
  try {
    const { scarcity } = await buildServerLib();
    const w = await scarcity.launchWindow();
    assert.ok(w.startsAt && w.endsAt && w.startsAt < Date.now() && Date.now() < w.endsAt);
  } finally {
    delete process.env.LAUNCH_STARTS_AT;
    delete process.env.LAUNCH_ENDS_AT;
  }
});

test('invalid env timestamps are ignored (never a fake window)', async () => {
  makeStubDb();
  process.env.LAUNCH_ENDS_AT = 'not-a-date';
  try {
    const { scarcity } = await buildServerLib();
    const w = await scarcity.launchWindow();
    assert.equal(w.endsAt, null, 'garbage ISO → null → fail-closed inactive');
  } finally {
    delete process.env.LAUNCH_ENDS_AT;
  }
});

test('cockpit end-date override wins over the env var', async () => {
  const db = makeStubDb();
  process.env.LAUNCH_ENDS_AT = new Date(Date.now() + HOUR).toISOString();
  db.scarcityState.findUnique = async () => ({ launchEndsAt: new Date(Date.now() + 48 * HOUR).toISOString() });
  try {
    const { scarcity } = await buildServerLib();
    const w = await scarcity.launchWindow();
    assert.ok(Math.abs(w.endsAt - (Date.now() + 48 * HOUR)) < 5_000, 'DB override beats env');
  } finally {
    delete process.env.LAUNCH_ENDS_AT;
  }
});
