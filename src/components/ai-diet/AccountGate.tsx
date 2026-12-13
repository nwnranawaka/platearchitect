'use client';

// ═══════════════════════════════════════════════════════════════
// ACCOUNT GATE — registration BEFORE the assessment (owner spec).
// Google / Facebook (one tap) or name+email. Creates the session so
// the plan, payment and emails are tied to an identity from step one
// and a paid user can always sign back in and restore their app.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowRight, KeyRound, Loader2, Mail, ShieldCheck, User } from 'lucide-react';
import FounderBrand from './FounderBrand';
import { EMAIL_RE } from '@/lib/email-normalize';

interface Props {
  onComplete: () => void;
  onExit: () => void;
  preset?: { name?: string; email?: string } | null;
}

export default function AccountGate({ onComplete, onExit, preset }: Props) {
  const [providers, setProviders] = useState<{ id: string; label: string }[]>([]);
  const [name, setName] = useState(preset?.name ?? '');
  const [email, setEmail] = useState(preset?.email ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Audit P0-1: a returning email-native user proves the mailbox with a
  // 6-digit code before the session binds to their existing profile.
  const [codeStep, setCodeStep] = useState(false);
  const [code, setCode] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  useEffect(() => {
    fetch('/api/auth/providers').then(r => r.json()).then(j => { if (Array.isArray(j?.providers)) setProviders(j.providers); }).catch(() => {});
  }, []);

  // Already signed in? Never show the gate again. A PENDING session goes
  // straight to the assessment (via onComplete) — unless it is an
  // UNVERIFIED email-native session, which may not adopt an existing
  // profile and must prove the mailbox first (prefill + code step).
  // A BOUND session is left to the page's restore effect — it routes
  // dashboard/free correctly, whereas blindly completing here would push
  // a paid user back into the assessment.
  useEffect(() => {
    let skip = false;
    fetch('/api/auth/me').then(r => r.json()).then(j => {
      if (skip || !j?.session) return;
      if (j.session.kind === 'pending') {
        window.localStorage.setItem('pa-pending-contact', JSON.stringify({ name: j.session.name, email: j.session.email }));
        const mayPass = j.session.provider !== 'email' || j.session.verified;
        if (mayPass) onComplete();
        else {
          setName(n => n || j.session.name || '');
          setEmail(e => e || j.session.email || '');
        }
      }
    }).catch(() => {});
    return () => { skip = true; };
  }, []);

  const emailOk = EMAIL_RE.test(email.trim());
  const submit = async () => {
    setErr(null);
    if (name.trim().length < 2 || !emailOk) { setErr('Enter your name and a valid email.'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/auth/email', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok) throw new Error(j?.error ?? 'Could not create your account');
      window.localStorage.setItem('pa-pending-contact', JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase() }));
      if (j?.codeRequired) {
        // Existing account — verify possession of the mailbox (audit P0-1).
        setCodeStep(true);
        setResendIn(60);
      } else {
        onComplete();
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not create your account');
    } finally {
      setBusy(false);
    }
  };

  const resendCode = async () => {
    if (resendIn > 0 || busy) return;
    setErr(null); setNotice(null); setBusy(true);
    try {
      const r = await fetch('/api/auth/email', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok) throw new Error(j?.error ?? 'Could not resend your code');
      setNotice('New code sent — check your inbox and spam folder.');
      setResendIn(60);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not resend your code');
      setResendIn(15);
    } finally { setBusy(false); }
  };

  const verifyCode = async () => {
    setErr(null);
    if (!/^\d{6}$/.test(code.trim())) { setErr('Enter the 6-digit code from your email.'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/auth/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok) throw new Error(j?.error ?? 'That code is not valid');
      onComplete();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'That code is not valid');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="god-root min-h-[100dvh] flex flex-col relative overflow-hidden">
      <div className="god-aurora-blob god-aurora-gold" aria-hidden />
      <div className="god-aurora-blob god-aurora-cyan" aria-hidden />

      <header className="god-safe-top sticky top-0 z-20 border-b border-white/5 bg-black/40 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FounderBrand variant="dark" />
            <span className="font-display font-bold tracking-tight hidden sm:inline">Plate <span className="god-text-gold">Architect</span></span>
          </div>
          <Button variant="ghost" size="sm" onClick={onExit} className="text-white/40 hover:text-white h-11">Back</Button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-md mx-auto px-4 sm:px-6 flex flex-col justify-center py-10">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
          <div className="text-[11px] uppercase tracking-[0.25em] text-[#C9F5DB] font-bold mb-3">Step 0 · your account</div>
          <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight leading-tight mb-3">
            Create your account —<br /><span className="god-text-gold">then build your plan.</span>
          </h1>
          <p className="text-white/50 text-sm leading-relaxed mb-7">
            Your plan, payment and daily coach stay linked to this account — sign in from any device and your app is exactly where you left it.
          </p>

          {/* social */}
          {providers.length > 0 && (
            <div className="space-y-2.5 mb-5">
              {providers.map(p => (
                <a key={p.id} href={`/api/auth/start?provider=${p.id}`}
                  className="flex items-center justify-center gap-2.5 rounded-xl border border-white/12 bg-white/[0.04] hover:bg-white/10 hover:border-white/25 transition-colors h-12 font-semibold text-sm">
                  {p.id === 'google'
                    ? <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 h-5 w-5" aria-hidden><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
                    : <span className="h-5 w-5 rounded-full bg-[#1877F2] text-white text-xs font-black flex items-center justify-center">f</span>}
                  Continue with {p.label}
                </a>
              ))}
            </div>
          )}

          {providers.length > 0 && (
            <div className="flex items-center gap-3 mb-5 text-[10px] uppercase tracking-widest text-white/25">
              <span className="flex-1 h-px bg-white/8" /> or with email <span className="flex-1 h-px bg-white/8" />
            </div>
          )}

          {/* email */}
          {codeStep ? (
            <div className="space-y-2.5">
              <p className="text-white/60 text-sm leading-relaxed">
                Welcome back — we sent a 6-digit code to <span className="text-white font-semibold">{email}</span>.
                Enter it below to open your account.
              </p>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/25" />
                <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
                  onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={e => e.key === 'Enter' && verifyCode()}
                  placeholder="······" aria-label="6-digit sign-in code"
                  className="pl-9 bg-white/5 border-white/10 rounded-xl h-12 text-lg tracking-[0.4em] font-bold" />
              </div>
              {err && <div className="text-red-400 text-xs px-1">{err}</div>}
              {notice && <div className="text-[#8FE8B0] text-xs px-1">{notice}</div>}
              <Button onClick={verifyCode} disabled={busy}
                className="god-btn-gold w-full rounded-xl h-12 font-bold">
                {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
                Verify & continue <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
              <button type="button" onClick={resendCode} disabled={busy || resendIn > 0}
                className="text-[11px] text-[#C8F169] hover:text-white underline py-3.5 px-1 disabled:opacity-40 disabled:no-underline">
                {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
              </button>
              <button type="button" onClick={() => { setCodeStep(false); setCode(''); setErr(null); setNotice(null); }}
                className="text-[11px] text-white/35 hover:text-white/60 underline py-3.5 px-1">
                Use a different email
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/25" />
                <Input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" autoComplete="name"
                  className="pl-9 bg-white/5 border-white/10 rounded-xl h-12" />
              </div>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/25" />
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com" autoComplete="email"
                  onKeyDown={e => e.key === 'Enter' && submit()}
                  className="pl-9 bg-white/5 border-white/10 rounded-xl h-12" />
              </div>
              {err && <div className="text-red-400 text-xs px-1">{err}</div>}
              <Button onClick={submit} disabled={busy}
                className="god-btn-gold w-full rounded-xl h-12 font-bold">
                {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <KeyRound className="h-4 w-4 mr-2" />}
                Start my free assessment <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}

          <div className="mt-6 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] text-white/35"><ShieldCheck className="h-3.5 w-3.5 text-[#8FE8B0]" /> No password needed — we link everything to your email.</div>
            <div className="text-[11px] text-white/30">Already have a plan? Continue with the same account to restore it.</div>
            <div className="text-[10px] text-white/25">We never share your data. One-tap unsubscribe in every email · <a href="/privacy" className="underline hover:text-white/50 inline-block py-3.5">privacy</a>.</div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
