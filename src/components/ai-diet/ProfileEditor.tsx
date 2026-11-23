'use client';

// ── PROFILE EDITOR — edit your data + profile picture ──
// Saves via the existing /api/profile bound-session update (server-
// authoritative; targets recompute server-side). Pic: downscaled to 256px
// client-side, uploaded to /api/profile/pic.
import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Check, PencilLine, X } from 'lucide-react';
import { toast } from 'sonner';
import type { ProfileSummary } from '@/lib/store';

interface Props {
  profile: ProfileSummary;
  onSaved: (p: Partial<ProfileSummary>) => void;
}

export default function ProfileEditor({ profile, onSaved }: Props) {
  const [open, setOpen] = useState(false);
  const [pic, setPic] = useState<string | null>(profile.profilePic ?? null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    fullName: profile.fullName ?? '',
    city: profile.city ?? '',
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
  });

  const uploadPic = async (file: File) => {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const el = new Image();
      el.onload = () => res(el);
      el.onerror = rej;
      el.src = URL.createObjectURL(file);
    });
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // center-crop square, then draw at 256
    const side = Math.min(img.width, img.height);
    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    if (dataUrl.length > 150_000) { toast.error('Image too large — try a smaller photo'); return; }
    setPic(dataUrl);
    const r = await fetch('/api/profile/pic', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: dataUrl }),
    });
    if (r.ok) toast.success('Profile photo updated');
    else toast.error((await r.json().catch(() => ({})))?.error ?? 'Upload failed');
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch('/api/profile', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: profile.goal, country: profile.country, city: form.city.trim() || profile.city,
          diet: profile.diet, allergies: [], age: profile.age, gender: profile.gender,
          weightKg: Math.max(30, Math.min(300, Number(form.weightKg) || profile.weightKg)),
          heightCm: Math.max(120, Math.min(230, Number(form.heightCm) || profile.heightCm)),
          workoutFreq: profile.workoutFreq, sleepHours: 7, stressLevel: 'moderate',
          macroPref: 'balanced', cookingTime: 30,
          fullName: form.fullName.trim().slice(0, 80) || profile.fullName, email: profile.email,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? 'Save failed');
      onSaved({ fullName: form.fullName.trim() || profile.fullName, city: form.city.trim() || profile.city, weightKg: j.profile?.weightKg ?? profile.weightKg, heightCm: j.profile?.heightCm ?? profile.heightCm });
      toast.success('Profile updated — your plan recalibrates with it');
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Edit profile"
        className="absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-full bg-[#C8F169] text-[#0A2415] flex items-center justify-center border-2 border-[#07180F] hover:scale-110 transition-transform">
        <PencilLine className="h-3 w-3" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center px-4"
            onClick={() => setOpen(false)}>
            <motion.div initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0B2416] p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-display font-black text-lg text-white">Edit profile</h3>
                <button onClick={() => setOpen(false)} aria-label="Close" className="text-white/40 hover:text-white"><X className="h-5 w-5" /></button>
              </div>

              {/* avatar + pic upload */}
              <div className="flex flex-col items-center gap-2 mb-5">
                <div className="relative">
                  {pic ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={pic} alt="Profile" className="w-20 h-20 rounded-full object-cover border-2 border-[#C8F169]/50" />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-stone-800 border-2 border-[#C8F169]/40 flex items-center justify-center text-2xl text-[#C8F169] font-bold">
                      {(profile.fullName ?? 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <button onClick={() => fileRef.current?.click()} aria-label="Change photo"
                    className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full bg-[#C8F169] text-[#0A2415] flex items-center justify-center border-2 border-[#0B2416] hover:scale-105 transition-transform">
                    <Camera className="h-4 w-4" />
                  </button>
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadPic(f); }} />
                </div>
                <div className="text-[10px] text-white/30">JPG/PNG · auto-resized to 256px</div>
              </div>

              <label className="block text-[10px] font-mono uppercase tracking-wider text-white/45 mb-1">Name</label>
              <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 h-11 text-base text-white/85 mb-3 focus:outline-none focus:ring-1 focus:ring-[#C8F169]/40" />

              <label className="block text-[10px] font-mono uppercase tracking-wider text-white/45 mb-1">City</label>
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 h-11 text-base text-white/85 mb-3 focus:outline-none focus:ring-1 focus:ring-[#C8F169]/40" />

              <div className="grid grid-cols-2 gap-3 mb-5">
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-white/45 mb-1">Weight (kg)</label>
                  <input type="number" value={form.weightKg} min={30} max={300}
                    onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })}
                    className="w-full rounded-xl border border-white/10 bg-black/40 px-3 h-11 font-mono text-base text-white/85 focus:outline-none focus:ring-1 focus:ring-[#C8F169]/40" />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-white/45 mb-1">Height (cm)</label>
                  <input type="number" value={form.heightCm} min={120} max={230}
                    onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })}
                    className="w-full rounded-xl border border-white/10 bg-black/40 px-3 h-11 font-mono text-base text-white/85 focus:outline-none focus:ring-1 focus:ring-[#C8F169]/40" />
                </div>
              </div>

              <button onClick={save} disabled={busy}
                className="w-full h-12 rounded-full bg-[#C8F169] text-black font-bold uppercase text-sm tracking-wide disabled:opacity-50 flex items-center justify-center gap-2">
                {busy ? 'Saving…' : <><Check className="h-4 w-4" /> Save changes</>}
              </button>
              <p className="mt-3 text-[10px] text-white/30 leading-relaxed">
                Changing weight or height recalibrates your targets server-side — your plan portions rescale with them.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
