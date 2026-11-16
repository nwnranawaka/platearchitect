// ─────────────────────────────────────────────────────────────
// AUDIT 2026-11 Phase 5 — PAYMENT LIFECYCLE (hermetic).
// Drives the REAL webhook core (src/lib/stripe-webhook.ts) with a
// stubbed D1 boundary: success, duplicate, amount-mismatch,
// invalid signature, refund revocation, subscription-cancel
// revocation, founder-activation dedupe, receipt fire-once.
// NO live payment systems are contacted — synthetic events only.
// ─────────────────────────────────────────────────────────────
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeStubDb, buildServerLib, stripeSign } from './helpers/server-lib.mjs';

const SECRET = 'whsec_test_123';
process.env.STRIPE_WEBHOOK_SECRET = SECRET;

const SESSION = {
  id: 'cs_live_test123',
  mode: 'payment',
  client_reference_id: 'prof_1',
  metadata: { profileId: 'prof_1', plan: 'launch' },
  amount_total: 4543,
  currency: 'usd',
  payment_intent: 'pi_test_1',
  payment_method_types: ['card'],
};

function event(type, object) {
  return JSON.stringify({ type, data: { object } });
}

test('signature: valid v1 header verifies; tampered payload and stale timestamps fail', async () => {
  const { stripeWebhook } = await buildServerLib();
  const payload = event('checkout.session.completed', SESSION);
  const sig = await stripeSign(payload, SECRET);
  assert.equal(stripeWebhook.verifyStripeSignature(payload, sig, SECRET), true);
  assert.equal(stripeWebhook.verifyStripeSignature(payload + ' ', sig, SECRET), false, 'tampered payload');
  const oldSig = await stripeSign(payload, SECRET, Math.floor(Date.now() / 1000) - 3600);
  assert.equal(stripeWebhook.verifyStripeSignature(payload, oldSig, SECRET), false, 'stale timestamp');
  assert.equal(stripeWebhook.verifyStripeSignature(payload, 't=1,v1=deadbeef', SECRET), false, 'wrong signature');
});

test('checkout.session.completed grants exactly once (idempotent on redelivery)', async () => {
  const db = makeStubDb();
  let paid = false;
  db.profile.findUnique = async () => ({ isPaid: paid });
  db.profile.update = async () => { paid = true; };
  const { stripeWebhook } = await buildServerLib();
  const payload = event('checkout.session.completed', SESSION);
  const first = await stripeWebhook.handleStripeEvent(JSON.parse(payload));
  assert.equal(first, 'claimed');
  const redelivery = await stripeWebhook.handleStripeEvent(JSON.parse(payload));
  assert.equal(redelivery, 'already', 'duplicate webhook does not double-grant');
});

test('amount gate: a mismatched charge never grants entitlement', async () => {
  makeStubDb();
  const { stripeWebhook } = await buildServerLib();
  const bad = { ...SESSION, amount_total: 100 }; // someone tampered the amount
  const r = await stripeWebhook.handleStripeEvent(JSON.parse(event('checkout.session.completed', bad)));
  assert.equal(r, 'amount-rejected');
});

test('delayed webhook + verify race: founder_activation written exactly once', async () => {
  const db = makeStubDb();
  let paid = false;
  db.profile.findUnique = async () => ({ isPaid: paid });
  db.profile.update = async () => { paid = true; };
  let activations = 0;
  db.campaignEvent.findFirst = async () => (activations > 0 ? { id: 'x' } : null);
  db.campaignEvent.create = async () => { activations += 1; };
  const { stripeWebhook } = await buildServerLib();
  await stripeWebhook.handleStripeEvent(JSON.parse(event('checkout.session.completed', SESSION)));
  // the checkout/verify path calls the same deduped helper after the webhook
  await stripeWebhook.emitFounderActivationOnce('prof_1');
  assert.equal(activations, 1, 'webhook + verify race collapses to one event');
});

test('charge.refunded revokes paid access (7-day money-back policy)', async () => {
  const db = makeStubDb();
  const revocations = [];
  db.payment.findFirst = async ({ where }) => (where.paymentIntentId === 'pi_test_1' ? { id: 'pay_1', profileId: 'prof_1' } : null);
  db.payment.updateMany = async ({ where, data }) => { revocations.push({ where, data }); return { count: 1 }; };
  let isPaid = true;
  db.profile.updateMany = async ({ data }) => { if (data.isPaid === false) isPaid = false; return { count: 1 }; };
  const { stripeWebhook } = await buildServerLib();
  const r = await stripeWebhook.handleStripeEvent(JSON.parse(event('charge.refunded', { payment_intent: 'pi_test_1' })));
  assert.equal(r, 'refunded');
  assert.equal(isPaid, false, 'entitlement revoked after refund');
  assert.ok(revocations.some((x) => x.data.status === 'refunded'));
});

test('customer.subscription.deleted revokes paid access', async () => {
  const db = makeStubDb();
  let isPaid = true;
  db.profile.updateMany = async ({ data }) => { if (data.isPaid === false) isPaid = false; return { count: 1 }; };
  const { stripeWebhook } = await buildServerLib();
  const r = await stripeWebhook.handleStripeEvent(JSON.parse(event('customer.subscription.deleted', { metadata: { profileId: 'prof_1' } })));
  assert.equal(r, 'revoked');
  assert.equal(isPaid, false);
});

test('markPaid fires the receipt email exactly once per profile', async () => {
  const db = makeStubDb();
  const emails = [];
  db.profile.findUnique = async () => ({ isPaid: false, email: 'founder@example.lk', fullName: 'Nimal Perera', country: 'Sri Lanka' });
  db.emailLog.create = async ({ data }) => { emails.push(data.type); };
  const { stripeWebhook } = await buildServerLib();
  await stripeWebhook.markPaid('prof_1', 'launch', 'cs_live_test123', 'pi_test_1', 'card');
  assert.deepEqual(emails, ['receipt'], 'receipt fires once with the grant');
  // second call = already-paid → no second receipt
  db.profile.findUnique = async () => ({ isPaid: true });
  await stripeWebhook.markPaid('prof_1', 'launch', 'cs_live_test123', 'pi_test_1', 'card');
  assert.equal(emails.length, 1);
});
