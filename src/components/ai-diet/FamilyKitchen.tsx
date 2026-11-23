'use client';

// ═══════════════════════════════════════════════════════════════
// FAMILY KITCHEN (V3 Phase 4) — shared meals, individual servings.
// Renders ONLY when the server reports FAMILY_KITCHEN_ENABLED=1
// (off in production until entitlement ships — the tab is hidden,
// never a dead button). Adults-only V1.
// ═══════════════════════════════════════════════════════════════
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChefHat, Copy, LogOut, Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import type { ProfileSummary } from '@/lib/store';

interface Member {
  profileId: string; role: string; isOwner: boolean; name: string;
  goal: string | null; diet: string;
  targets: { calories: number; protein: number; carbs: number; fat: number } | null;
}
interface FamilyState {
  enabled: boolean;
  household: { id: string; name: string; ownerProfileId: string } | null;
  members?: Member[];
}
interface MemberPlate {
  member: string; goal: string | null; ok: boolean;
  verdict?: string; totals?: { kcal: number; protein: number };
  deltas?: { kcalPct: number; proteinPct: number };
  components?: { name: string; nameSi: string; grams: number; household: { qty: number; unitEn: string; unitSi: string } }[];
  reasons?: string[];
}

const SIMPLE_MENU = [
  { foodId: 'rice-red' }, { foodId: 'dhal-curry' }, { foodId: 'fish-curry' },
  { foodId: 'beans-curry' }, { foodId: 'gotukola-sambol' },
];

export default function FamilyKitchen({ profile }: { profile: ProfileSummary }) {
  const si = profile.country === 'Sri Lanka';
  const L = (en: string, siTxt: string) => (si ? siTxt : en);
  const [state, setState] = useState<FamilyState>({ enabled: false, household: null });
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [plates, setPlates] = useState<{ plates: MemberPlate[]; shopping: { nameEn: string; nameSi: string; grams: number }[] } | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/family?profileId=${profile.id}`);
      const j = await r.json();
      setState({ enabled: !!j.enabled, household: j.household ?? null, members: j.members });
    } catch { /* flag off / network — stay hidden */ }
  }, [profile.id]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/family?profileId=${profile.id}`)
      .then((r) => r.json())
      .then((j) => { if (!cancelled) setState({ enabled: !!j.enabled, household: j.household ?? null, members: j.members }); })
      .catch(() => { /* flag off / network — stay hidden */ });
    return () => { cancelled = true; };
  }, [profile.id]);

  const act = async (body: Record<string, unknown>) => {
    setBusy(true);
    try {
      const r = await fetch('/api/family', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? 'Request failed');
      await load();
      return j;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Request failed');
      return null;
    } finally {
      setBusy(false);
    }
  };

  if (!state.enabled) return null; // flag off → tab hidden entirely

  const cookOnce = async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/family', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'plates', profileId: profile.id, slot: 'dinner', components: SIMPLE_MENU }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? 'Could not plan the shared menu');
      setPlates({ plates: j.plates, shopping: j.shopping });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not plan the shared menu');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#8FE8B0]/30 bg-[#8FE8B0]/10 px-3 py-1 text-[11px] font-bold text-[#8FE8B0]">
          <Users className="h-3 w-3" /> {L('FAMILY KITCHEN · BETA', 'පවුලේ මුළුතැන්ගෙය · බීටා')}
        </div>
        <h2 className="god-heading mt-2 text-2xl font-black tracking-tight sm:text-3xl">
          {L('One pot. Every plate its own.', 'එකම මුට්ටියයි. හැම පිඟානක්ම තමන්ගේම.')}
        </h2>
        <p className="mt-1.5 text-sm text-white/50">
          {L(
            'Cook the same curry pot — each adult gets portions scaled to their own targets and allergies. Adults-only in this version; family pricing comes later.',
            'එකම කරි උයන්න — හැම වැඩිහිටියෙක්ම තමන්ගේ ඉලක්ක සහ ඇලර්ජි වලට ගැලපෙන ප්‍රමාණ ලබනවා. මෙය වැඩිහිටියන් සඳහා පමණි; පවුලේ මිල ගණන් පසුව එනවා.',
          )}
        </p>
      </div>

      {!state.household ? (
        <div className="god-panel space-y-3 rounded-2xl p-4">
          <div className="flex gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)}
              placeholder={L('Kitchen name', 'මුළුතැන්ගෙයේ නම')}
              className="min-h-[44px] flex-1 rounded-xl border border-white/10 bg-black/30 px-3 text-base text-white/85 placeholder:text-white/30 focus:border-[#8FE8B0]/50 focus:outline-none" />
            <Button onClick={() => act({ action: 'create', profileId: profile.id, name })} disabled={busy}
              className="god-touch bg-[#C8F169] font-bold text-black hover:bg-[#A9D94A]">
              <Plus className="mr-1 h-4 w-4" />{L('Create', 'හදන්න')}
            </Button>
          </div>
          <div className="flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)}
              placeholder={L('Invite code from family', 'පවුලෙන් ලැබුණු කේතය')}
              className="min-h-[44px] flex-1 rounded-xl border border-white/10 bg-black/30 px-3 text-base text-white/85 placeholder:text-white/30 focus:border-[#8FE8B0]/50 focus:outline-none" />
            <Button onClick={() => act({ action: 'join', profileId: profile.id, code })} disabled={busy} variant="outline"
              className="god-touch border-white/15 font-bold text-white/80">
              {L('Join', 'සම්බන්ධ වන්න')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="god-panel rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-white/85">{state.household.name}</div>
                <div className="text-[11px] text-white/40">
                  {L('Invite code', 'ආරාධනා කේතය')}: <button
                    className="underline decoration-dotted"
                    onClick={() => { navigator.clipboard?.writeText(state.household!.id); toast.success(L('Code copied', 'කේතය පිටපත් විය')); }}>
                    {state.household.id.slice(0, 12)}… <Copy className="inline h-3 w-3" />
                  </button>
                </div>
              </div>
              <Button onClick={() => act({ action: 'leave', profileId: profile.id })} disabled={busy} variant="outline"
                className="god-touch border-white/15 text-white/60">
                <LogOut className="mr-1 h-4 w-4" />{L('Leave', 'ඉවත් වන්න')}
              </Button>
            </div>
            <div className="mt-3 space-y-2">
              {(state.members ?? []).map((m) => (
                <div key={m.profileId} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-xs">
                  <span className="font-semibold text-white/80">{m.name}{m.isOwner ? ' · ' + L('owner', 'හිමිකරු') : ''}</span>
                  <span className="text-white/40">
                    {m.targets ? `${m.targets.calories} kcal · ${m.targets.protein} g ` + L('protein', 'ප්‍රෝටීන්') : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <Button onClick={cookOnce} disabled={busy}
            className="w-full bg-[#C8F169] py-3.5 text-sm font-black text-black hover:bg-[#A9D94A]">
            <ChefHat className="mr-2 h-4 w-4" />
            {L('Plan a shared dinner (rice, fish curry, dhal, beans, gotukola)', 'බත්, මාළු කරි, පරිප්පු, බෝංචි, ගොටුකොළ රාත්‍රී කෑමට සැලසුම් කරන්න')}
          </Button>

          {plates && (
            <div className="space-y-3">
              {plates.plates.map((p) => (
                <div key={p.member} className="god-panel rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-bold text-white/85">{p.member}</div>
                    {p.ok ? (
                      <span className="text-[11px] font-bold text-[#C8F169]">
                        {p.totals?.kcal} kcal · {p.totals?.protein} g {L('protein', 'ප්‍රෝටීන්')}
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-red-300">{L('menu does not fit', 'වෑද්ද ගැලපෙන්නේ නැහැ')}</span>
                    )}
                  </div>
                  {p.ok && (
                    <div className="mt-2 space-y-1 text-[11px] text-white/55">
                      {p.components?.map((c) => (
                        <div key={c.name}>
                          · {si ? c.nameSi : c.name} — <b className="text-white/80">{c.household.qty} {si ? c.household.unitSi : c.household.unitEn}</b> ({c.grams} g)
                        </div>
                      ))}
                    </div>
                  )}
                  {!p.ok && (
                    <ul className="mt-1 list-disc pl-4 text-[11px] text-red-200/80">{p.reasons?.map((r, i) => <li key={i}>{r}</li>)}</ul>
                  )}
                </div>
              ))}
              {plates.shopping.length > 0 && (
                <div className="god-panel rounded-2xl p-4">
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white/40">
                    {L('Shopping for the whole pot', 'සම්පූර්ණ වෑද්දට බඩු')}
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {plates.shopping.map((s) => (
                      <span key={s.nameEn} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-white/65">
                        {si ? s.nameSi : s.nameEn} · {s.grams} g
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
