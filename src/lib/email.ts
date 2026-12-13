// ─────────────────────────────────────────────────────────────
// EMAIL ENGINE — Resend REST API (no SDK), branded templates,
// dedupe via EmailLog, one-click unsubscribe (HMAC token).
// From-address works once platearchitect.com is verified in
// Resend (records are in docs/deploy-cloudflare.md §6).
// ─────────────────────────────────────────────────────────────
import { db } from '@/lib/db';
import { OFFER } from './pricing';

const RESEND_API = 'https://api.resend.com/emails';
const FROM = 'Plate Architect <support@platearchitect.com>'; // verified Resend domain sender; support@ is the published contact
const SITE = 'https://platearchitect.com';

interface SendArgs {
  to: string;
  subject: string;
  html: string;
  type: string;            // welcome | pitch | winback
  profileId?: string;
}

/** Fire one email through Resend; always logs to EmailLog; never throws. */
export async function sendEmail(args: SendArgs): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  try {
    if (!key) {
      await db.emailLog.create({ data: { profileId: args.profileId, to: args.to, type: args.type, status: 'failed', error: 'RESEND_API_KEY not set' } });
      console.error('[email] RESEND_API_KEY not set — cannot send', { type: args.type });
      return { ok: false, error: 'no key' };
    }
    const res = await fetch(RESEND_API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [args.to], subject: args.subject, html: args.html }),
      signal: AbortSignal.timeout(8000),
    });
    const j = await res.json().catch(() => ({}));
    const ok = res.ok && !!j.id;
    await db.emailLog.create({
      data: { profileId: args.profileId, to: args.to, type: args.type, status: ok ? 'sent' : 'failed', providerId: j.id ?? null, error: ok ? null : String(j.message ?? res.status).slice(0, 180) },
    });
    if (!ok) console.error('[email] Resend rejected send', { type: args.type, status: res.status, message: String(j.message ?? '').slice(0, 180) });
    return { ok, error: ok ? undefined : String(j.message ?? res.status) };
  } catch (e) {
    try {
      await db.emailLog.create({ data: { profileId: args.profileId, to: args.to, type: args.type, status: 'failed', error: String((e as Error)?.message ?? e).slice(0, 180) } });
    } catch { /* logging best-effort */ }
    return { ok: false, error: 'network' };
  }
}

/** True when this profile already received this email type. */
export async function alreadySent(profileId: string, type: string): Promise<boolean> {
  const hit = await db.emailLog.findFirst({ where: { profileId, type, status: 'sent' } });
  return !!hit;
}

// ── SIGN-IN CODE (audit P0-1) ───────────────────────────────────
// Small, self-contained template — no marketing layout, one job:
// deliver the 6-digit mailbox proof for returning email-native users.
export function authCodeEmail(firstName: string, code: string): string {
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#0b0b0e;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0b0e;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="420" cellpadding="0" cellspacing="0" style="max-width:420px;width:100%;background:#121218;border:1px solid rgba(200,241,105,0.18);border-radius:20px;padding:32px;text-align:center;">
  <tr><td style="font-size:12px;letter-spacing:6px;color:#C8F169;font-weight:700;padding-bottom:14px;">PLATE&nbsp;ARCHITECT</td></tr>
  <tr><td style="color:#ffffff;font-size:20px;font-weight:800;padding-bottom:10px;">Your sign-in code</td></tr>
  <tr><td style="color:#c9cdd4;font-size:14px;line-height:1.6;padding-bottom:18px;">Hi ${firstName}, enter this code to continue. It expires in about 20 minutes.</td></tr>
  <tr><td><div style="display:inline-block;background:rgba(200,241,105,0.1);border:1px solid rgba(200,241,105,0.35);border-radius:14px;padding:16px 28px;font-size:32px;font-weight:800;letter-spacing:8px;color:#C8F169;">${code}</div></td></tr>
  <tr><td style="color:#6b7078;font-size:11px;line-height:1.6;padding-top:18px;">Didn't request this? Ignore it — your account is safe and nothing has changed.</td></tr>
</table>
</td></tr></table></body></html>`;
}

/** HMAC unsubscribe token for an email.
 *  V3.1 rotation-safety: NEW tokens sign with SESSION_SECRET (stable across
 *  ADMIN_TOKEN rotations); verification accepts BOTH keys so links in emails
 *  already delivered keep working forever. */
const unsubKeys = () => [process.env.SESSION_SECRET, process.env.ADMIN_TOKEN ?? 'dev'].filter(Boolean) as string[];

async function unsubHmac(keyStr: string, email: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(keyStr), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('unsub:' + email));
  return email + '.' + Buffer.from(sig).toString('base64url');
}

export async function unsubToken(email: string): Promise<string> {
  return unsubHmac(unsubKeys()[0]!, email);
}

export async function verifyUnsubToken(token: string): Promise<string | null> {
  const idx = token.lastIndexOf('.');
  if (idx < 1) return null;
  const email = token.slice(0, idx);
  for (const k of unsubKeys()) {
    if ((await unsubHmac(k, email)) === token) return email;
  }
  return null;
}

// ── RECEIPT (audit P1-5) ────────────────────────────────────────
// Fires once, server-side, on the first isPaid flip (webhook OR
// checkout/verify) and on admin bank-transfer approval.
export interface ReceiptData {
  name: string;
  email: string;
  planName: string;      // e.g. "Founder Annual"
  priceLabel: string;    // charged LKR label, e.g. "Rs 14,900"
  chargeNote?: string;   // optional extra line
  cadence: string;       // "/year" | "/month" | "once"
  renewalNote?: string;  // verbatim renewal copy from pricing.ts
  guaranteeNote?: string;
}

export function receiptEmail(d: ReceiptData): { subject: string; html: string } {
  const once = d.cadence.includes('once');
  const billing = once ? 'one-time' : d.cadence.includes('year') ? 'yearly' : 'monthly';
  return {
    subject: `Your PlateArchitect receipt — ${d.planName} (${d.priceLabel})`,
    html: layout({
      preheader: `${d.planName} confirmed — your plan is unlocked.`,
      title: `Payment received, ${esc(d.name)}.`,
      bodyHtml: `
        <p><strong style="color:#C8F169;">${esc(d.planName)}</strong> is confirmed and your app is fully unlocked — every module, every future update${once ? ', forever' : ''}.</p>
        ${statRow([['Plan', esc(d.planName)], ['Amount', esc(d.priceLabel)], ['Billing', billing]])}
        ${d.renewalNote ? `<p style="margin-top:14px;">${esc(d.renewalNote)}</p>` : ''}
        ${d.chargeNote ? `<p style="color:#8b9099;font-size:12px;margin-top:14px;">${esc(d.chargeNote)}</p>` : ''}
        <p style="margin-top:16px;">You can re-download your plan anytime, from any device — sign in with this email and your app restores itself.</p>
        <p style="color:#8b9099;font-size:12px;">${esc(d.guaranteeNote ?? OFFER.guaranteeCopy)}</p>`,
      ctaLabel: 'Open my plan →',
      ctaUrl: SITE,
      email: d.email,
    }),
  };
}

// ── BRANDED LAYOUT ──────────────────────────────────────────────
function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function layout(o: { preheader: string; title: string; bodyHtml: string; ctaLabel: string; ctaUrl: string; email: string }): string {
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#0b0b0e;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">${o.preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0b0e;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#121218;border:1px solid rgba(200,241,105,0.18);border-radius:20px;overflow:hidden;">
  <tr><td style="padding:28px 32px 0;">
    <div style="font-size:12px;letter-spacing:6px;color:#C8F169;font-weight:700;">PLATE&nbsp;ARCHITECT</div>
  </td></tr>
  <tr><td style="padding:14px 32px 0;">
    <h1 style="margin:0;color:#ffffff;font-size:26px;line-height:1.25;font-weight:800;">${o.title}</h1>
  </td></tr>
  <tr><td style="padding:18px 32px 0;color:#c9cdd4;font-size:15px;line-height:1.65;">${o.bodyHtml}</td></tr>
  <tr><td style="padding:26px 32px 6px;" align="left">
    <a href="${o.ctaUrl}" style="display:inline-block;background:linear-gradient(180deg,#C8F169,#A9D94A);color:#0b0b0e;font-weight:700;font-size:15px;text-decoration:none;padding:14px 30px;border-radius:12px;">${o.ctaLabel}</a>
  </td></tr>
  <tr><td style="padding:26px 32px 30px;border-top:1px solid rgba(255,255,255,0.06);margin-top:18px;">
    <div style="color:#6b7078;font-size:11px;line-height:1.6;">
      Plate Architect — AI-audited nutrition plans · WHO/NASM/ACSM standards.<br>
      This email provides general nutrition information, not medical advice.<br>
      <a href="${SITE}/api/email/unsubscribe?token=${encodeURIComponent(o.email)}" style="color:#6b7078;">Unsubscribe</a>
    </div>
  </td></tr>
</table>
</td></tr></table></body></html>`;
}

function statRow(items: [string, string][]): string {
  const cells = items.map(([l, v]) => `<td style="padding:10px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;text-align:center;">
    <div style="font-size:10px;letter-spacing:1.5px;color:#8b9099;text-transform:uppercase;font-weight:700;">${l}</div>
    <div style="font-size:17px;color:#C8F169;font-weight:800;margin-top:3px;">${v}</div></td>`).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="8"><tr>${cells}</tr></table>`;
}

// ── TEMPLATES ───────────────────────────────────────────────────
export interface WelcomeData {
  name: string; email: string; goal: string; city: string; country: string;
  kcal: number; protein: number; carbs: number; fat: number; water: number;
  auditPassed: number; auditTotal: number; recipeCount: number;
}

export function welcomeEmail(d: WelcomeData): { subject: string; html: string } {
  return {
    subject: `${d.name}, your audited 7-day plan is ready — ${d.kcal} kcal, ${d.auditPassed}/${d.auditTotal} gates passed`,
    html: layout({
      preheader: `Built from ${d.recipeCount} verified ${d.country} recipes and synced to live ${d.city} weather.`,
      title: `Your architecture is complete, ${esc(d.name)}.`,
      bodyHtml: `
        <p>Your 7-day plan has been generated <strong style="color:#C9F5DB;">and audited</strong> — every day checked against ${d.auditTotal} safety and accuracy gates before it reached you.</p>
        ${statRow([['Daily target', `${d.kcal} kcal`], ['Protein', `${d.protein} g`], ['Carbs / Fat', `${d.carbs} / ${d.fat} g`], ['Water', `${d.water} L`]])}
        <p style="margin:18px 0 8px;">Built for <strong style="color:#ffffff;">${esc(d.city)}, ${esc(d.country)}</strong> from ${d.recipeCount} verified local recipes, synced to live weather — your ${esc(d.goal.replace('_', ' ').toLowerCase())} targets are computed on the NASM standard (Mifflin-St Jeor).</p>
        <p style="color:#8b9099;font-size:13px;">Audit certificate: ${d.auditPassed}/${d.auditTotal} checks passed · AI Audit Engine</p>`,
      ctaLabel: 'Open my plan →',
      ctaUrl: SITE,
      email: d.email,
    }),
  };
}

export interface PitchData {
  name: string; email: string; goal: string; diet: string; city: string;
  kcal: number; protein: number; auditPassed: number; auditTotal: number;
  /** @deprecated seat counters are retired; accepted and ignored. */
  seatsLeft?: number;
  /** @deprecated prices come from pricing.ts; accepted and ignored. */
  founderPrice?: string;
}

export function pitchEmail(d: PitchData, variant: 'paywall' | 'winback' = 'paywall'): { subject: string; html: string } {
  const winback = variant === 'winback';
  const annual = OFFER.plans.annual;
  return {
    subject: winback
      ? `${d.name}, we kept your ${d.kcal} kcal plan safe — Founder Annual is still open`
      : `${d.name}, your plan passed ${d.auditPassed}/${d.auditTotal} audit gates — here's what's still locked`,
    html: layout({
      preheader: `Founder Annual ${annual.priceLabel}/year (standard Rs ${annual.standardLkr.toLocaleString('en-US')}/year) until ${OFFER.endsAtLabel}.`,
      title: winback ? `Your plan isn't going anywhere, ${esc(d.name)}.` : `One step left, ${esc(d.name)}.`,
      bodyHtml: `
        <p>You architected something real: a <strong style="color:#ffffff;">${d.kcal} kcal, ${d.protein}g-protein</strong> plan for ${esc(d.goal.replace('_', ' ').toLowerCase())}, built from local ${esc(d.city)} foods, weather-synced, and verified by ${d.auditPassed}/${d.auditTotal} independent audit gates.</p>
        <p style="margin:16px 0 8px;font-weight:700;color:#ffffff;">Locked until you upgrade:</p>
        <ul style="margin:0 0 14px;padding-left:20px;color:#c9cdd4;">
          <li style="margin-bottom:6px;">Full recipes — ingredients in grams, chef steps, local market staples</li>
          <li style="margin-bottom:6px;">One-tap meal swaps — every swap re-audited against your macros</li>
          <li style="margin-bottom:6px;">Your daily coach — briefs, streaks, hydration, photo logging</li>
        </ul>
        <p><strong style="color:#C8F169;">Founder Annual: ${annual.priceLabel}/year</strong> (standard Rs ${annual.standardLkr.toLocaleString('en-US')}/year) until ${OFFER.endsAtLabel}. ${esc(annual.renewalCopy)}</p>
        <p style="color:#8b9099;font-size:12px;">${esc(OFFER.guaranteeCopy)} Lifetime (Rs ${OFFER.plans.lifetime.lkr.toLocaleString('en-US')} once) and Monthly (Rs ${OFFER.plans.monthly.lkr.toLocaleString('en-US')}/month) are also available at checkout.</p>`,
      ctaLabel: winback ? `Unlock my plan — Founder Annual ${annual.priceLabel}/yr →` : 'Unlock my plan →',
      ctaUrl: `${SITE}/?plan=annual#pricing`,
      email: d.email,
    }),
  };
}
