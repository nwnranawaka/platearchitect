'use client';

// ── /lk header social row — compact Google/Facebook entry points so mobile
// visitors see social login without opening the account gate first.
// Renders ONLY providers actually configured server-side (/api/auth/providers).
import { useEffect, useState } from 'react';

export default function SocialRow() {
  const [providers, setProviders] = useState<{ id: string; label: string }[]>([]);
  useEffect(() => {
    fetch('/api/auth/providers')
      .then((r) => r.json())
      .then((j) => { if (Array.isArray(j?.providers)) setProviders(j.providers); })
      .catch(() => {});
  }, []);
  if (!providers.length) return null;
  return (
    <div className="flex items-center gap-1.5" aria-label="Google / Facebook පිවිසුම">
      {providers.map((p) => (
        <a key={p.id} href={`/api/auth/start?provider=${p.id}`}
          aria-label={`Continue with ${p.label}`}
          title={`Continue with ${p.label}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-xs font-bold text-white/80 transition-colors hover:border-[#C8F169]/50 hover:text-[#C8F169]">
          {p.id === 'google' ? 'G' : 'f'}
        </a>
      ))}
    </div>
  );
}
