'use client';

// ═══════════════════════════════════════════════════════════════
// ADMIN COCKPIT — single-operator control room (noindex).
// Login → Overview KPIs · Users · Payments · Campaign · System.
// ═══════════════════════════════════════════════════════════════
import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Activity, Users2, CreditCard, Megaphone, LogOut, Search, ChevronLeft, ChevronRight,
  ShieldCheck, Trash2, KeyRound, RefreshCw, Eye, X, CheckCircle2, AlertTriangle,
  MessageCircle, Lock,
} from 'lucide-react';
import SupportInbox, { type SupportMsg } from './SupportInbox';

type Overview = {
  kpis: {
    profiles: number; paid: number; conversion: number; plans: number;
    engine: { ai: number; database: number }; avgAuditScore: number | null;
    checkIns: number; photoLogs: number; recipes: number;
    revenueCents: number; mrrCents: number; lifetimeCount: number;
    livePaidCount: number; demoPaidCount: number; supportNew?: number; supportTotal?: number;
  };
  signupsPerDay: { d: string; n: number }[];
  countries: [string, number][];
  topAuditCodes: [string, number][];
  scarcity: { claimed: number; totalSpots: number; lifetimeClaimed: number; lifetimeSpots: number; campaignEndsAt?: string };
  generatedAt: string;
};

type UserRow = {
  id: string; goal: string; country: string; city: string; diet: string; gender: string; age: number;
  targetCalories: number; proteinTarget: number; isPaid: boolean; createdAt: string;
  fullName: string | null; email: string | null; whatsapp: string | null;
  authProvider: string | null; cuisinePref: string | null;
  engine: string | null; audit: { score: number; checksPassed: number; checksTotal: number } | null;
  payment: { provider: string; status: string; amountCents: number } | null;
  checkIns: number; photoLogs: number;
};

/* SupportMsg shape is imported from ./SupportInbox */

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<'overview' | 'users' | 'payments' | 'support' | 'campaign'>('overview');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<{ users: UserRow[]; total: number; page: number; pages: number } | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [payments, setPayments] = useState<{ payments: Record<string, unknown>[]; total: number; page: number; pages: number } | null>(null);
  const [payPage, setPayPage] = useState(1);
  const [scarcityForm, setScarcityForm] = useState<{ claimed: number; lifetimeClaimed: number; launchEndsAt: string; launchStartsAt: string } | null>(null);
  const [funnel, setFunnel] = useState<{ events: Record<string, number>; paidLaunch: number; launchSpots: number; countries?: { country: string | null; events: number }[]; sources: { source: string | null; campaign: string | null; events: number }[] } | null>(null);
  const [support, setSupport] = useState<{ messages: SupportMsg[]; counts: { new: number; total: number } } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const api = useCallback(async (path: string, init?: RequestInit) => {
    const r = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } });
    if (r.status === 401) { setAuthed(false); throw new Error('unauthorized'); }
    return r.json();
  }, []);

  const loadOverview = useCallback(() => { api('/api/admin/overview').then(setOverview).catch(() => {}); }, [api]);
  const loadUsers = useCallback(() => {
    api(`/api/admin/users?search=${encodeURIComponent(search)}&page=${page}`).then(setUsers).catch(() => {});
  }, [api, search, page]);
  const loadPayments = useCallback(() => {
    api(`/api/admin/payments?page=${payPage}`).then(setPayments).catch(() => {});
  }, [api, payPage]);

  useEffect(() => {
    const t = setTimeout(() => { fetch('/api/admin/overview').then(r => { setAuthed(r.ok); if (r.ok) loadOverview(); }).catch(() => setAuthed(false)); }, 0);
    return () => clearTimeout(t);
  }, [loadOverview]);
  useEffect(() => {
    if (!(authed && tab === 'users')) return;
    const t = setTimeout(() => { loadUsers(); }, 0);
    return () => clearTimeout(t);
  }, [authed, tab, loadUsers]);
  useEffect(() => {
    if (!(authed && tab === 'payments')) return;
    const t = setTimeout(() => { loadPayments(); }, 0);
    return () => clearTimeout(t);
  }, [authed, tab, loadPayments]);
  useEffect(() => {
    if (!(authed && tab === 'campaign')) return;
    const t = setTimeout(() => {
      api('/api/admin/scarcity').then((j) => setScarcityForm({ claimed: j.state.claimed, lifetimeClaimed: j.state.lifetimeClaimed, launchEndsAt: j.state.launchEndsAt ?? '', launchStartsAt: j.state.launchStartsAt ?? '' })).catch(() => {});
      api('/api/admin/campaign-funnel').then(setFunnel).catch(() => {});
    }, 0);
    return () => clearTimeout(t);
  }, [authed, tab, api]);
  const loadSupport = useCallback(() => {
    api('/api/admin/support').then(setSupport).catch(() => {});
  }, [api]);
  useEffect(() => {
    if (!(authed && tab === 'support')) return;
    const t = setTimeout(() => { loadSupport(); }, 0);
    return () => clearTimeout(t);
  }, [authed, tab, loadSupport]);

  const notify = (m: string) => { setFlash(m); setTimeout(() => setFlash(null), 2600); };
  const userAction = async (id: string, action: string, plan?: string) => {
    if (action === 'delete' && !confirm('Delete this user permanently? Cascades to plan, payments, check-ins and photo logs.')) return;
    await api(`/api/admin/users/${id}`, { method: 'POST', body: JSON.stringify(plan ? { action, plan } : { action }) });
    const msg: Record<string, string> = {
      delete: 'User deleted',
      grant_paid: 'Paid access granted (Payment row recorded)',
      bank_pending: 'Bank transfer marked PENDING',
      bank_approve: 'Bank transfer APPROVED — receipt emailed, seats claimed',
      bank_reject: 'Bank transfer REJECTED — entitlement revoked',
      refund_paid: 'Refund recorded — entitlement revoked',
      revoke_paid: 'Access revoked',
    };
    notify(msg[action] ?? 'Done');
    loadUsers();
  };

  if (authed === null) {
    return (
      <div className="min-h-screen bg-[#07180F] text-white/40 flex flex-col items-center justify-between font-mono text-sm">
        <div className="flex-1 flex items-center justify-center">checking session…</div>
        <footer className="py-6 text-center text-[11px] font-sans text-white/25 space-y-1">
          <div>© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.</div>
          <div>Geniuzlab, 403, 8th Floor, Galle Road, Colombo 03, Sri Lanka</div>
        </footer>
      </div>
    );
  }
  if (!authed) return <LoginScreen onOk={() => { setAuthed(true); loadOverview(); }} />;

  const k = overview?.kpis;
  return (
    <div className="min-h-screen bg-[#07180F] text-white/85">
      {/* header */}
      <header className="sticky top-0 z-30 border-b border-white/5 bg-black/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-auto rounded-xl bg-[#0B2E1F] p-1.5 border border-[#C8F169]/25 flex items-center justify-center">
              <img src="/brand/founder-logo.png" alt="PlateArchitect" width={40} height={28} className="h-7 w-auto block" draggable={false} />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight flex items-center gap-1.5 font-['Space_Grotesk']">
                PlateArchitect <span className="text-[#C8F169] text-xs px-1.5 py-0.5 rounded bg-[#C8F169]/10 border border-[#C8F169]/20">COCKPIT</span>
              </div>
              <div className="text-[10px] text-white/40 font-mono">operator console · {overview ? new Date(overview.generatedAt).toLocaleTimeString() : '…'}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => { loadOverview(); notify('KPIs refreshed'); }}
              className="god-btn-ghost gap-1.5 text-xs"><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>
            <Button variant="outline" size="sm" onClick={async () => { await fetch('/api/admin/login', { method: 'DELETE' }); setAuthed(false); }}
              className="god-btn-ghost gap-1.5 text-xs"><LogOut className="h-3.5 w-3.5" /> Lock</Button>
          </div>
        </div>
        {/* tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3 flex gap-1.5 overflow-x-auto">
          {([['overview', 'Overview', Activity], ['users', 'Users', Users2], ['payments', 'Payments', CreditCard], ['support', 'Support', MessageCircle], ['campaign', 'Campaign', Megaphone]] as const).map(([v, label, Icon]) => (
            <button key={v} onClick={() => setTab(v)}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${tab === v ? 'bg-gradient-to-b from-[#C8F169] to-[#A9D94A] text-black' : 'text-white/55 hover:text-white'}`}>
              <Icon className="h-4 w-4" /> {label}
              {v === 'support' && (overview?.kpis.supportNew ?? 0) > 0 && (
                <span className="ml-0.5 rounded-full bg-red-500/80 text-white text-[10px] font-bold px-1.5 py-0.5 leading-none">{overview?.kpis.supportNew}</span>
              )}
            </button>
          ))}
        </div>
      </header>

      {flash && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-xl border border-[#C8F169]/40 bg-[#C8F169]/10 px-4 py-2 text-sm text-[#C8F169] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {flash}
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-16">
        {tab === 'overview' && (overview && k ? <OverviewTab o={overview} /> : <Loading />)}
        {tab === 'users' && (
          users ? (
            <div>
              <div className="flex flex-col sm:flex-row gap-2 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30" />
                  <Input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search id, city, country, goal, diet…"
                    className="pl-9 bg-white/5 border-white/10 rounded-xl" />
                </div>
                <div className="text-xs text-white/40 self-center whitespace-nowrap">{users.total} users</div>
              </div>
              <UserTable users={users.users} onInspect={async (id) => setDetail(await api(`/api/admin/users/${id}`))} onAction={userAction} />
              <Pager page={users.page} pages={users.pages} onPage={setPage} />
            </div>
          ) : <Loading />
        )}
        {tab === 'payments' && (
          payments ? (
            <div>
              <div className="text-xs text-white/40 mb-3">{payments.total} payment records</div>
              <div className="god-panel rounded-2xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="text-white/40 border-b border-white/5">
                    <tr>{['when', 'where', 'offer', 'mode', 'status', 'session'].map(h => <th key={h} className="text-left font-semibold px-4 py-3 uppercase tracking-wider">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {payments.payments.map((p, i) => (
                      <tr key={String(p.id)} className={i % 2 ? 'bg-white/[0.015]' : ''}>
                        <td className="px-4 py-2.5 text-white/60 whitespace-nowrap">{new Date(String(p.createdAt)).toLocaleString()}</td>
                        <td className="px-4 py-2.5 text-white/60">{String(p.where)}</td>
                        <td className="px-4 py-2.5 font-bold text-[#C8F169]">${(Number(p.amountCents) / 100).toFixed(2)}</td>
                        <td className="px-4 py-2.5"><span className={p.provider === 'live' ? 'text-[#C9F5DB]' : 'text-white/40'}>{String(p.provider)}</span></td>
                        <td className="px-4 py-2.5"><span className={p.status === 'paid' ? 'text-emerald-400' : 'text-white/40'}>{String(p.status)}</span></td>
                        <td className="px-4 py-2.5 text-white/30 font-mono text-[10px] truncate max-w-[140px]">{String(p.sessionRef ?? '—')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={payments.page} pages={payments.pages} onPage={setPayPage} />
            </div>
          ) : <Loading />
        )}
        {tab === 'support' && (
          support ? (
            <SupportInbox
              data={support}
              onAction={async (id, action, reply) => {
                const j = await api('/api/admin/support', { method: 'POST', body: JSON.stringify({ id, action, reply }) }).catch(() => null);
                notify(action === 'reply' ? (j?.emailed ? 'Reply sent by email' : 'Reply saved (no email on file)') : 'Marked read');
                loadSupport();
              }}
            />
          ) : <Loading />
        )}
        {tab === 'campaign' && (
          overview && scarcityForm ? (
            <div className="space-y-4">
              <div className="grid lg:grid-cols-2 gap-4">
              <div className="god-panel rounded-2xl p-5">
                <h3 className="font-bold mb-1 flex items-center gap-2"><Megaphone className="h-4 w-4 text-[#C8F169]" /> Founder campaign</h3>
                <p className="text-xs text-white/40 mb-4">Server-authoritative reserves (displayed counters = stored reserve + REAL paid Payment rows — no drift, no seeding).</p>
                <label className="block text-[11px] uppercase tracking-wider text-white/40 mb-1">Monthly claimed (of {overview.scarcity.totalSpots})</label>
                <Input type="number" value={scarcityForm.claimed} onChange={e => setScarcityForm({ ...scarcityForm, claimed: Number(e.target.value) })} className="bg-white/5 border-white/10 rounded-xl mb-4" />
                <label className="block text-[11px] uppercase tracking-wider text-white/40 mb-1">Lifetime claimed (of {overview.scarcity.lifetimeSpots})</label>
                <Input type="number" value={scarcityForm.lifetimeClaimed} onChange={e => setScarcityForm({ ...scarcityForm, lifetimeClaimed: Number(e.target.value) })} className="bg-white/5 border-white/10 rounded-xl mb-4" />
                <Button onClick={async () => {
                  await api('/api/admin/scarcity', { method: 'POST', body: JSON.stringify(scarcityForm) });
                  notify('Campaign updated'); loadOverview();
                }} className="god-btn-gold font-semibold rounded-xl h-11 px-6">Save counters</Button>
                {overview.scarcity.campaignEndsAt && (
                  <div className="mt-4 text-xs text-white/40">Founder window ends <span className="text-white/70">{new Date(overview.scarcity.campaignEndsAt).toLocaleString()}</span></div>
                )}
                <div className="mt-6 border-t border-white/10 pt-4">
                  <h4 className="mb-1 text-xs font-bold uppercase tracking-wider text-white/50">Founder flash window — start & deadline (Asia/Colombo clock)</h4>
                  <p className="mb-2 text-[11px] leading-relaxed text-white/35">Arm/re-arm the රු14,900 lifetime window WITHOUT a redeploy. Both boundaries gate display AND checkout fail-closed. Empty = fall back to the LAUNCH_STARTS_AT / LAUNCH_ENDS_AT deploy vars (absent = no window).</p>
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        type="datetime-local"
                        aria-label="Campaign start"
                        value={scarcityForm.launchStartsAt ? new Date(scarcityForm.launchStartsAt).toISOString().slice(0, 16) : ''}
                        onChange={(e) => {
                          const v = e.target.value;
                          setScarcityForm({ ...scarcityForm, launchStartsAt: v ? new Date(v).toISOString() : '' });
                        }}
                        className="bg-white/5 border-white/10 rounded-xl"
                      />
                      <Button
                        onClick={async () => {
                          const { launchStartsAt } = scarcityForm;
                          const body = launchStartsAt === '' ? { launchStartsAt: null } : { launchStartsAt };
                          await api('/api/admin/scarcity', { method: 'POST', body: JSON.stringify(body) });
                          notify(launchStartsAt === '' ? 'Start override cleared' : `Window opens → ${new Date(launchStartsAt).toLocaleString()}`);
                        }}
                        className="god-btn-gold font-semibold rounded-xl h-11 px-6 whitespace-nowrap"
                      >
                        {scarcityForm.launchStartsAt ? 'Set start' : 'Clear start'}
                      </Button>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        type="datetime-local"
                        aria-label="Campaign deadline"
                        value={scarcityForm.launchEndsAt ? new Date(scarcityForm.launchEndsAt).toISOString().slice(0, 16) : ''}
                        onChange={(e) => {
                          const v = e.target.value;
                          setScarcityForm({ ...scarcityForm, launchEndsAt: v ? new Date(v).toISOString() : '' });
                        }}
                        className="bg-white/5 border-white/10 rounded-xl"
                      />
                      <Button
                        onClick={async () => {
                          const { launchEndsAt } = scarcityForm;
                          const body = launchEndsAt === '' ? { launchEndsAt: null } : { launchEndsAt };
                          await api('/api/admin/scarcity', { method: 'POST', body: JSON.stringify(body) });
                          notify(launchEndsAt === '' ? 'Override cleared' : `Window armed → ${new Date(launchEndsAt).toLocaleString()}`);
                          api('/api/admin/campaign-funnel').then(setFunnel).catch(() => {});
                        }}
                        className="god-btn-gold font-semibold rounded-xl h-11 px-6 whitespace-nowrap"
                      >
                        {scarcityForm.launchEndsAt ? 'Set deadline' : 'Clear override'}
                      </Button>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setScarcityForm({ ...scarcityForm, launchStartsAt: new Date().toISOString(), launchEndsAt: new Date(Date.now() + 15 * 24 * 3600_000).toISOString() })}
                      className="god-btn-ghost text-xs"
                    >
                      Launch now · +15d
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setScarcityForm({ ...scarcityForm, launchEndsAt: new Date(Date.now() + 15 * 24 * 3600_000).toISOString() })}
                      className="god-btn-ghost text-xs"
                    >
                      End +15d from now
                    </Button>
                  </div>
                </div>
              </div>
              <div className="god-panel rounded-2xl p-5">
                <h3 className="font-bold mb-3 flex items-center gap-2"><Eye className="h-4 w-4 text-[#8FE8B0]" /> What users see now</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-white/50">Monthly (real claimed)</span><span className="font-bold text-[#C8F169]">{overview.scarcity.claimed}/{overview.scarcity.totalSpots}</span></div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-[#C8F169] to-[#A9D94A]" style={{ width: `${(overview.scarcity.claimed / overview.scarcity.totalSpots) * 100}%` }} /></div>
                  <div className="flex justify-between"><span className="text-white/50">Lifetime (real claimed)</span><span className="font-bold text-[#C8F169]">{overview.scarcity.lifetimeClaimed}/{overview.scarcity.lifetimeSpots}</span></div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-[#8FE8B0] to-[#5FC493]" style={{ width: `${(overview.scarcity.lifetimeClaimed / overview.scarcity.lifetimeSpots) * 100}%` }} /></div>
                </div>
              </div>
              </div>
              <EmailPanel api={api} notify={notify} />
              {funnel && (
                <div className="god-panel rounded-2xl p-5 lg:col-span-2">
                  <h3 className="mb-1 flex items-center gap-2 font-bold"><Megaphone className="h-4 w-4 text-[#8FE8B0]" /> /lk/founder-48 funnel</h3>
                  <p className="mb-4 text-xs text-white/40">CampaignEvent counts (server-allowlisted) + REAL paid launch payments (4543¢).</p>
                  <div className="mb-4 flex items-baseline gap-3">
                    <span className="text-3xl font-black text-[#C8F169] tabular-nums">{funnel.paidLaunch}</span>
                    <span className="text-xs text-white/40">/ {funnel.launchSpots} launch seats paid</span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      ['founder_page_view', 'Page views'],
                      ['founder_cta_click', 'CTA clicks'],
                      ['assessment_start', 'Assessment start'],
                      ['assessment_complete', 'Assessment done'],
                      ['founder_offer_view', 'Offer viewed'],
                      ['stripe_checkout_start', 'Checkout start'],
                      ['stripe_payment_success', 'Paid (client)'],
                      ['bank_transfer_start', 'Bank start'],
                      ['whatsapp_click', 'WhatsApp clicks'],
                      ['founder_activation', 'Activations'],
                    ].map(([k, label]) => (
                      <div key={k} className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-white/35">{label}</div>
                        <div className="text-lg font-bold tabular-nums">{funnel.events[k] ?? 0}</div>
                      </div>
                    ))}
                  </div>
                  {(funnel.countries?.length ?? 0) > 0 && (
                    <div className="mt-4">
                      <div className="mb-1.5 text-[10px] uppercase tracking-wider text-white/35">Top countries (edge geo)</div>
                      <div className="space-y-1 text-xs">
                        {funnel.countries?.map((c, i) => (
                          <div key={i} className="flex justify-between text-white/55">
                            <span>{c.country}</span>
                            <span className="tabular-nums">{c.events}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {funnel.sources.length > 0 && (
                    <div className="mt-4">
                      <div className="mb-1.5 text-[10px] uppercase tracking-wider text-white/35">Top UTM sources</div>
                      <div className="space-y-1 text-xs">
                        {funnel.sources.map((s, i) => (
                          <div key={i} className="flex justify-between text-white/55">
                            <span>{s.source}{s.campaign ? ` · ${s.campaign}` : ''}</span>
                            <span className="tabular-nums">{s.events}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : <Loading />
        )}
      </main>

      <footer className="py-6 text-center text-[11px] text-white/25 space-y-1">
        <div>© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.</div>
        <div>Geniuzlab, 403, 8th Floor, Galle Road, Colombo 03, Sri Lanka</div>
      </footer>

      {/* user detail drawer */}
      {detail && <UserDrawer d={detail} onClose={() => setDetail(null)} onAction={userAction} />}
    </div>
  );
}

function Loading() { return <div className="py-16 text-center text-white/30 text-sm font-mono">loading…</div>; }

/** Email outreach panel — recent log + blast to free users. */
function EmailPanel({ api, notify }: { api: (path: string, init?: RequestInit) => Promise<Record<string, unknown>>; notify: (m: string) => void }) {
  const [log, setLog] = useState<{ emails: { to: string; type: string; status: string; error: string | null; createdAt: string }[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const load = useCallback(() => {
    const t = setTimeout(() => { api('/api/admin/emails').then((j) => setLog(j as unknown as { emails: { to: string; type: string; status: string; error: string | null; createdAt: string }[] })).catch(() => {}); }, 0);
    return () => clearTimeout(t);
  }, [api]);
  useEffect(() => load(), [load]);
  return (
    <div className="god-panel rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h3 className="font-bold flex items-center gap-2"><Activity className="h-4 w-4 text-[#C8F169]" /> Email outreach</h3>
        <Button variant="outline" size="sm" disabled={busy} onClick={async () => {
          if (!confirm('Send the Pro pitch to every free user with an email (deduped)?')) return;
          setBusy(true); setResult(null);
          const j = await api('/api/admin/emails', { method: 'POST', body: JSON.stringify({ action: 'blast' }) });
          setBusy(false);
          setResult(`sent ${j.sent ?? 0} · skipped ${j.skipped ?? 0} (already pitched) · failed ${j.failed ?? 0}`);
          notify('Blast complete'); load();
        }} className="god-btn-gold font-semibold rounded-xl h-9 px-4 text-xs">
          {busy ? 'sending…' : 'Blast Pro pitch → free users'}
        </Button>
      </div>
      <p className="text-xs text-white/40 mb-3">Welcome emails fire automatically at plan generation; pitch at the paywall; win-back on decline. Skips paid + opted-out users; one per type per user.</p>
      {result && <div className="text-xs text-[#C8F169] mb-3">{result}</div>}
      <div className="overflow-x-auto">
        <table className="w-full text-xs min-w-[560px]">
          <thead className="text-white/40 border-b border-white/5">
            <tr>{['when', 'to', 'type', 'status'].map(h => <th key={h} className="text-left font-semibold px-3 py-2 uppercase tracking-wider">{h}</th>)}</tr>
          </thead>
          <tbody>
            {(log?.emails ?? []).slice(0, 10).map((e, i) => (
              <tr key={i} className={i % 2 ? 'bg-white/[0.015]' : ''}>
                <td className="px-3 py-2 text-white/50 whitespace-nowrap">{new Date(e.createdAt).toLocaleString()}</td>
                <td className="px-3 py-2 text-white/70">{e.to}</td>
                <td className="px-3 py-2 text-white/50">{e.type}</td>
                <td className="px-3 py-2"><span className={e.status === 'sent' ? 'text-emerald-400' : 'text-red-400'}>{e.status}</span>{e.error ? <span className="text-white/30 text-[10px] ml-1">{e.error.slice(0, 40)}</span> : null}</td>
              </tr>
            ))}
            {!(log?.emails ?? []).length && <tr><td colSpan={4} className="px-3 py-4 text-white/30 text-center">no emails yet — they start with the first registration</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function hasDeepScan(p: Record<string, unknown> | undefined): boolean {
  const ds = p?.deepScan as Record<string, unknown> | undefined;
  if (!ds) return false;
  return Object.values(ds).some(v => (Array.isArray(v) ? v.length > 0 : !!v));
}

function LoginScreen({ onOk }: { onOk: () => void }) {
  const [token, setToken] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); setErr(null);
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
    setBusy(false);
    if (r.ok) onOk(); else setErr('Invalid operator token');
  };
  return (
    <div className="min-h-screen bg-[#06170e] relative overflow-hidden flex items-center justify-center px-4">
      {/* ambient spotlights (Stitch: admin_command_vault_login_desktop) */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(11,36,22,0.65),rgba(6,23,14,0.98))] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#C8F169]/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#C8F169]/10 rounded-full blur-3xl pointer-events-none" />
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 w-full max-w-md">
        {/* top security ticker */}
        <div className="w-full mb-6 flex items-center justify-between px-4 py-2 rounded-full bg-[#021109]/80 backdrop-blur-md border border-white/5">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C8F169] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#C8F169]" />
            </span>
            <span className="text-[10px] uppercase tracking-widest font-mono text-white/50">Node 04 · Metabolic Cloud</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#C8F169]" />
            <span className="text-[10px] font-mono font-semibold text-[#C8F169]">29-Gate Active</span>
          </div>
        </div>
        {/* command vault container */}
        <div className="w-full rounded-3xl bg-[#0B2416]/85 backdrop-blur-2xl border border-white/10 p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#C8F169]/40 to-transparent" />
          {/* official emblem + clearance badge + vault typography */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="relative flex items-center justify-center w-20 h-20 rounded-3xl bg-[#0B2E1F]/80 border border-[#C8F169]/30 shadow-[0_0_25px_rgba(200,241,105,0.15)] mb-3">
              <img
                src="/brand/founder-logo.png"
                alt="PlateArchitect Official Emblem"
                width={64}
                height={48}
                className="h-12 w-auto block drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
                draggable={false}
              />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E5A93C] animate-pulse" />
              <span className="text-[10px] uppercase tracking-widest font-mono text-white/60">Restricted Console • Level 4</span>
            </div>
            <h1 className="font-bold text-xl uppercase tracking-tight text-white font-['Space_Grotesk']">PlateArchitect Vault</h1>
            <p className="text-xs text-white/45 mt-0.5">Clinical Command &amp; Revenue Settlement Engine</p>
          </div>
          {/* security credential status pill */}
          <div className="mt-6 flex items-center justify-between p-3 rounded-full bg-[#021109]/80">
            <div className="flex items-center gap-2 pl-2">
              <Lock className="h-4 w-4 text-[#8FE8B0]" />
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-white/80">29-Gate Telemetry MFA</span>
            </div>
            <div className="flex items-center gap-1.5 pr-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C8F169] animate-pulse" />
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#C8F169]">Terminal Monitored</span>
            </div>
          </div>
          {/* vault credential field */}
          <div className="mt-6">
            <label className="block text-[10px] font-mono uppercase tracking-wider text-white/45 mb-2">Operator Passkey</label>
            <Input type="password" value={token} onChange={e => setToken(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()}
              placeholder="ADMIN_TOKEN" className="bg-[#021109]/80 border-white/10 rounded-2xl mb-3 font-mono text-sm h-12 focus:border-[#C8F169] focus:ring-1 focus:ring-[#C8F169]/40" />
            {err && <div className="text-red-400 text-xs mb-3">{err}</div>}
            <Button onClick={go} disabled={busy || !token}
              className="w-full h-12 rounded-full bg-[#C8F169] text-black font-bold uppercase tracking-wide text-sm shadow-lg shadow-[#C8F169]/20 hover:bg-[#b5e053] border-0 disabled:opacity-50">
              {busy ? 'verifying…' : <><KeyRound className="h-4 w-4 mr-1.5" /> Unlock Vault</>}
            </Button>
          </div>
          <div className="mt-4 flex items-center gap-2 text-[10px] text-white/30 font-mono">
            <ShieldCheck className="h-3 w-3 text-[#8FE8B0]" /> HMAC-signed session · 12h · httpOnly · all actions server-authoritative
          </div>
        </div>
        <footer className="mt-6 text-center text-[11px] text-white/25 space-y-1">
          <div>© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.</div>
          <div>Geniuzlab, 403, 8th Floor, Galle Road, Colombo 03, Sri Lanka</div>
        </footer>
      </motion.div>
    </div>
  );
}

function Kpi({ label, value, sub, accent }: { label: string; value: string | number; sub?: string; accent?: 'gold' | 'cyan' }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="god-panel rounded-2xl p-4">
      <div className={`text-[10px] uppercase tracking-widest font-bold mb-1.5 ${accent === 'cyan' ? 'text-[#C9F5DB]' : 'text-[#C8F169]'}`}>{label}</div>
      <div className="font-bold text-2xl tabular-nums">{value}</div>
      {sub && <div className="text-[11px] text-white/35 mt-0.5">{sub}</div>}
    </motion.div>
  );
}

function OverviewTab({ o }: { o: Overview }) {
  const k = o.kpis;
  const maxDay = Math.max(1, ...o.signupsPerDay.map(d => d.n));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi label="Users" value={k.profiles} sub={`${k.paid} paid · ${k.conversion}% conversion`} />
        <Kpi label="Revenue (live)" value={`$${(k.revenueCents / 100).toFixed(2)}`} sub={`${k.livePaidCount} live · ${k.demoPaidCount} demo`} accent="cyan" />
        <Kpi label="MRR" value={`$${(k.mrrCents / 100).toFixed(2)}`} sub={`${k.lifetimeCount} lifetime seats`} />
        <Kpi label="Avg audit score" value={k.avgAuditScore ?? '—'} sub={`${k.plans} plans · ${k.engine.ai} AI / ${k.engine.database} DB`} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Kpi label="Check-ins" value={k.checkIns} />
        <Kpi label="Photo logs" value={k.photoLogs} />
        <Kpi label="Recipes" value={k.recipes} />
        <Kpi label="Support inbox" value={k.supportNew ?? 0} sub={`${k.supportTotal ?? 0} total`} accent={k.supportNew ? 'gold' : undefined} />
        <Kpi label="Campaign" value={`${o.scarcity.claimed}/${o.scarcity.totalSpots}`} sub={`lifetime ${o.scarcity.lifetimeClaimed}/${o.scarcity.lifetimeSpots}`} accent="cyan" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="god-panel rounded-2xl p-5 lg:col-span-2">
          <h3 className="font-bold mb-4 text-sm">Signups — last 14 days</h3>
          <div className="flex items-end gap-1.5 h-32">
            {o.signupsPerDay.map(d => (
              <div key={d.d} className="flex-1 flex flex-col items-center gap-1" title={`${d.d}: ${d.n}`}>
                <div className="w-full rounded-t bg-gradient-to-t from-[#7CB23D] to-[#C8F169] min-h-[3px]" style={{ height: `${(d.n / maxDay) * 100}%` }} />
                <span className="text-[9px] text-white/25">{d.d.slice(5)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="god-panel rounded-2xl p-5">
          <h3 className="font-bold mb-3 text-sm">Top audit findings (fleet)</h3>
          <div className="space-y-2">
            {o.topAuditCodes.length ? o.topAuditCodes.map(([code, n]) => (
              <div key={code}>
                <div className="flex justify-between text-[11px] mb-0.5"><span className="text-white/60">{code}</span><span className="text-white/40">{n}×</span></div>
                <div className="h-1.5 rounded-full bg-white/8 overflow-hidden"><div className="h-full bg-[#8FE8B0]/70" style={{ width: `${Math.min(100, n * 12)}%` }} /></div>
              </div>
            )) : <div className="text-xs text-white/30">no findings recorded</div>}
          </div>
          <h3 className="font-bold mt-5 mb-2 text-sm">Top countries</h3>
          <div className="text-xs space-y-1">
            {o.countries.map(([c, n]) => <div key={c} className="flex justify-between"><span className="text-white/60">{c}</span><span className="text-white/40">{n}</span></div>)}
          </div>
        </div>
      </div>
    </div>
  );
}

function UserTable({ users, onInspect, onAction }: { users: UserRow[]; onInspect: (id: string) => void; onAction: (id: string, action: string, plan?: string) => void }) {
  return (
    <div className="god-panel rounded-2xl overflow-x-auto">
      <table className="w-full text-xs min-w-[760px]">
        <thead className="text-white/40 border-b border-white/5">
          <tr>{['user', 'profile', 'targets', 'plan', 'engagement', 'status', 'actions'].map(h => <th key={h} className="text-left font-semibold px-4 py-3 uppercase tracking-wider">{h}</th>)}</tr>
          {/* user col now shows name/email/auth-provider/cuisine-pref */}
        </thead>
        <tbody>
          {users.map((u, i) => (
            <tr key={u.id} className={i % 2 ? 'bg-white/[0.015]' : ''}>
              <td className="px-4 py-2.5">
                <div className="text-white/85">{u.fullName ?? <span className="text-white/30">unnamed</span>}</div>
                <div className="text-[10px] text-white/45 truncate max-w-[150px]">{u.email ?? u.whatsapp ?? '—'}</div>
                <div className="mt-1 flex gap-1 items-center">
                  {u.authProvider && <span className="rounded-full border border-[#8FE8B0]/30 bg-[#8FE8B0]/8 px-1.5 py-0.5 text-[9px] font-bold text-[#C9F5DB]">{u.authProvider}</span>}
                  {u.cuisinePref && <span className="rounded-full border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] text-white/40">{u.cuisinePref}</span>}
                </div>
                <div className="font-mono text-[10px] text-white/30 mt-1">{u.id.slice(-8)} · {new Date(u.createdAt).toLocaleDateString()}</div>
              </td>
              <td className="px-4 py-2.5">
                <div className="text-white/80">{u.goal.replace('_', ' ')} · {u.diet}</div>
                <div className="text-white/35 text-[10px]">{u.city}, {u.country} · {u.gender[0].toUpperCase()}{u.age}</div>
              </td>
              <td className="px-4 py-2.5 text-white/60 whitespace-nowrap">{u.targetCalories} kcal · P{u.proteinTarget}g</td>
              <td className="px-4 py-2.5">
                <div className={u.engine === 'ai' ? 'text-[#C9F5DB]' : 'text-white/50'}>{u.engine ?? '—'}</div>
                {u.audit && <div className="text-[10px] text-white/35">{u.audit.checksPassed}/{u.audit.checksTotal} · score {u.audit.score}</div>}
              </td>
              <td className="px-4 py-2.5 text-white/50 whitespace-nowrap">{u.checkIns} check-ins · {u.photoLogs} photos</td>
              <td className="px-4 py-2.5">
                {u.isPaid
                  ? <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300">PAID</span>
                  : <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-white/40">FREE</span>}
                {u.payment?.status === 'paid' && <div className="text-[9px] text-white/30 mt-0.5">{u.payment.provider} ${(u.payment.amountCents / 100).toFixed(2)}</div>}
              </td>
              <td className="px-4 py-2.5">
                <div className="flex gap-1.5">
                  <button onClick={() => onInspect(u.id)} className="rounded-lg border border-[#8FE8B0]/30 bg-[#8FE8B0]/8 px-2.5 py-1 text-[10px] font-semibold text-[#C9F5DB] hover:bg-[#8FE8B0]/15" title="Inspect"><Eye className="h-3 w-3" /></button>
                  <button onClick={() => onAction(u.id, u.isPaid ? 'revoke_paid' : 'grant_paid')}
                    className={`rounded-lg border px-2.5 py-1 text-[10px] font-semibold ${u.isPaid ? 'border-amber-400/30 bg-amber-400/8 text-amber-300 hover:bg-amber-400/15' : 'border-emerald-400/30 bg-emerald-400/8 text-emerald-300 hover:bg-emerald-400/15'}`}
                    title={u.isPaid ? 'Revoke access' : 'Grant access'}><KeyRound className="h-3 w-3" /></button>
                  <button onClick={() => onAction(u.id, 'delete')} className="rounded-lg border border-red-400/30 bg-red-400/8 px-2.5 py-1 text-[10px] font-semibold text-red-300 hover:bg-red-400/15" title="Delete"><Trash2 className="h-3 w-3" /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 mt-4 text-xs text-white/50">
      <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => onPage(page - 1)} className="god-btn-ghost rounded-full h-8 w-8" aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
      <span className="tabular-nums">page {page} / {pages}</span>
      <Button variant="outline" size="icon" disabled={page >= pages} onClick={() => onPage(page + 1)} className="god-btn-ghost rounded-full h-8 w-8" aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
    </div>
  );
}

function UserDrawer({ d, onClose, onAction }: { d: Record<string, unknown>; onClose: () => void; onAction: (id: string, action: string, plan?: string) => void }) {
  const p = d.profile as Record<string, unknown> | undefined;
  const plan = d.planSummary as Record<string, unknown> | null;
  const audit = d.audit as { score?: number; checksPassed?: number; checksTotal?: number; repairs?: string[]; deterministic?: { issues?: { severity: string; code: string; message: string }[] } } | null;
  const payment = d.payment as { provider?: string; status?: string; amountCents?: number; sessionRef?: string } | null;
  const id = String(p?.id ?? '');
  const [bankPlan, setBankPlan] = useState('launch');
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6" onClick={onClose}>
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={e => e.stopPropagation()}
        className="god-panel rounded-t-3xl sm:rounded-3xl w-full max-w-2xl max-h-[88vh] overflow-y-auto god-scrollbar p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="font-bold text-lg">{String(p?.goal ?? '').replace('_', ' ')} · {String(p?.diet ?? '')}</h2>
            <div className="text-xs text-white/40 font-mono">{id}</div>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
          {[['Location', `${p?.city}, ${p?.country}`], ['Body', `${p?.gender} ${p?.age}y · ${p?.weightKg}kg`],
            ['BMR/TDEE', `${p?.bmr}/${p?.tdee}`], ['Target', `${p?.targetCalories} kcal · P${p?.proteinTarget}g`]].map(([l, v]) => (
            <div key={l} className="rounded-xl bg-white/[0.03] border border-white/5 p-3">
              <div className="text-[9px] uppercase tracking-wider text-white/35 font-bold">{l}</div>
              <div className="text-xs text-white/75 mt-0.5">{v}</div>
            </div>
          ))}
        </div>

        {audit && (
          <div className="rounded-2xl border border-[#8FE8B0]/20 bg-[#8FE8B0]/[0.04] p-4 mb-4">
            <div className="flex items-center gap-2 mb-2 text-sm font-semibold text-[#C9F5DB]">
              <ShieldCheck className="h-4 w-4" /> Audit: {audit.checksPassed}/{audit.checksTotal} checks · score {audit.score}
            </div>
            <div className="space-y-1">
              {(audit.deterministic?.issues ?? []).slice(0, 6).map((i, ix) => (
                <div key={ix} className="text-[11px] flex gap-2">
                  <AlertTriangle className={`h-3 w-3 mt-0.5 shrink-0 ${i.severity === 'critical' ? 'text-red-400' : i.severity === 'major' ? 'text-amber-400' : 'text-white/30'}`} />
                  <span className="text-white/55">{i.message}</span>
                </div>
              ))}
              {!(audit.deterministic?.issues ?? []).length && <div className="text-[11px] text-white/40">no deterministic findings</div>}
            </div>
            {(audit.repairs ?? []).length > 0 && (
              <div className="text-[10px] text-white/35 mt-2">{audit.repairs!.length} auto-repairs applied</div>
            )}
          </div>
        )}

        {plan && (
          <div className="mb-4">
            <div className="text-[10px] uppercase tracking-wider text-white/35 font-bold mb-2">Plan — {String(plan.engine)} engine · per-day totals</div>
            <div className="grid grid-cols-7 gap-1">
              {(plan.days as { day: number; kcal: number; p: number }[]).map(dd => (
                <div key={dd.day} className="rounded-lg bg-white/[0.03] border border-white/5 p-2 text-center">
                  <div className="text-[9px] text-white/30">D{dd.day}</div>
                  <div className="text-[11px] font-bold text-[#C8F169]">{dd.kcal}</div>
                  <div className="text-[9px] text-white/40">P{dd.p}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="text-[11px] text-white/45 mb-5">
          {(d.checkIns as unknown[])?.length ?? 0} check-ins · {(d.photoLogs as unknown[])?.length ?? 0} photo logs ·
          {' '}{((p?.likedRecipes as unknown[]) ?? []).length} loved dishes ·
          {' '}{hasDeepScan(p) ? 'deep scan on file' : 'no deep scan'}
        </div>

        {/* ── payment state + bank-transfer lifecycle (audit P1-4/Phase 10) ── */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-[10px] uppercase tracking-wider text-white/35 font-bold">Payment lifecycle</div>
            {payment && (
              <div className="text-xs">
                <span className="text-white/50">{payment.provider ?? '—'} · </span>
                <span className={`font-bold ${payment.status === 'paid' ? 'text-[#C8F169]' : payment.status === 'pending' ? 'text-amber-300' : payment.status === 'rejected' || payment.status === 'refunded' || payment.status === 'cancelled' ? 'text-red-300' : 'text-white/60'}`}>
                  {payment.status ?? '—'} · {(payment.amountCents ?? 0)}¢ · {payment.sessionRef?.slice(0, 24) ?? '—'}
                </span>
              </div>
            )}
          </div>
          <p className="text-[11px] text-white/35 mb-2 leading-relaxed">
            Bank transfers arrive as WhatsApp slips. Record the outcome HERE — approvals create a REAL Payment row (counts toward the 500-seat pool + revenue) and email the receipt.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select value={bankPlan} onChange={(e) => setBankPlan(e.target.value)} aria-label="Bank plan"
              className="h-9 rounded-xl bg-white/5 border border-white/10 px-2 text-xs">
              <option value="launch">launch · 4543¢ (රු14,900)</option>
              <option value="lifetime">lifetime · 29900¢ ($299)</option>
              <option value="monthly">monthly · 999¢ ($9.99)</option>
              <option value="runner">runner · 302¢ (රු990)</option>
            </select>
            <Button variant="outline" onClick={() => { onAction(id, 'bank_pending', bankPlan); }}
              className="rounded-xl h-9 px-4 text-xs border-white/15 text-white/70">Mark pending</Button>
            <Button onClick={() => { onAction(id, 'bank_approve', bankPlan); }}
              className={`rounded-xl h-9 px-4 text-xs font-bold ${p?.isPaid ? '' : 'god-btn-gold'}`} variant={p?.isPaid ? 'outline' : 'default'}>
              Approve transfer
            </Button>
            <Button variant="outline" onClick={() => { if (confirm('Reject this bank transfer? Entitlement is revoked.')) { onAction(id, 'bank_reject', bankPlan); } }}
              className="rounded-xl h-9 px-4 text-xs border-red-400/30 text-red-300 hover:bg-red-400/10">Reject</Button>
            <Button variant="outline" onClick={() => { if (confirm('Record refund? Paid access is revoked immediately (7-day policy).')) { onAction(id, 'refund_paid', bankPlan); } }}
              className="rounded-xl h-9 px-4 text-xs border-amber-400/30 text-amber-300 hover:bg-amber-400/10">Refund</Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => { onAction(id, p?.isPaid ? 'revoke_paid' : 'grant_paid', bankPlan); }}
            className={`font-semibold rounded-xl h-10 px-5 text-xs ${p?.isPaid ? '' : 'god-btn-gold'}`} variant={p?.isPaid ? 'outline' : 'default'}>
            <KeyRound className="h-3.5 w-3.5 mr-1.5" /> {p?.isPaid ? 'Revoke access' : 'Grant paid access'}
          </Button>
          <Button variant="outline" onClick={() => { if (confirm('Delete user permanently?')) { onAction(id, 'delete'); onClose(); } }}
            className="rounded-xl h-10 px-5 text-xs border-red-400/30 text-red-300 hover:bg-red-400/10"><Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete user</Button>
        </div>
      </motion.div>
    </div>
  );
}
