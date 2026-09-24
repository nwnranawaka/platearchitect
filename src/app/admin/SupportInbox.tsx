'use client';

// SUPPORT INBOX — user messages sent from the app, with email reply.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';

export type SupportMsg = {
  id: string; profileId: string | null; name: string; email: string | null;
  whatsapp: string | null; message: string; status: string; adminReply: string | null; createdAt: string;
};

export default function SupportInbox({ data, onAction }: {
  data: { messages: SupportMsg[]; counts: { new: number; total: number } };
  onAction: (id: string, action: string, reply?: string) => Promise<unknown> | void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-3">
      <div className="text-sm text-white/50">{data.counts.new} new · {data.counts.total} total messages</div>
      {data.messages.length === 0 && (
        <div className="god-panel rounded-2xl p-8 text-center text-sm text-white/35">
          No messages yet — they arrive here the moment a user writes from the app.
        </div>
      )}
      {data.messages.map((m) => (
        <div key={m.id} className={`god-panel rounded-2xl p-4 ${m.status === 'new' ? 'border-[#C8F169]/30' : ''}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm">{m.name}</span>
                {m.status === 'new' && <span className="rounded-full bg-red-500/80 text-white text-[9px] font-bold px-1.5 py-0.5">NEW</span>}
                {m.status === 'replied' && <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 text-emerald-300 text-[9px] font-bold px-1.5 py-0.5">REPLIED</span>}
              </div>
              <div className="text-[11px] text-white/40 mt-0.5 truncate">
                {m.email ?? 'no email'}{m.whatsapp ? ` · ${m.whatsapp}` : ''} · {new Date(m.createdAt).toLocaleString()}{m.profileId ? ` · user ${m.profileId.slice(-8)}` : ' · anonymous'}
              </div>
            </div>
            {m.status === 'new' && (
              <button onClick={() => onAction(m.id, 'read')} className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-white/60 hover:bg-white/10">Mark read</button>
            )}
          </div>
          <p className="text-sm text-white/75 leading-relaxed mt-3 whitespace-pre-wrap">{m.message}</p>
          {m.adminReply && (
            <div className="mt-3 rounded-xl border border-emerald-400/25 bg-emerald-400/5 p-3 text-sm text-white/60 whitespace-pre-wrap">↩ {m.adminReply}</div>
          )}
          {openId === m.id ? (
            <div className="mt-3 space-y-2">
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} autoFocus
                placeholder="Write your reply — it is emailed to the user (if we have their address)…"
                className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-sm text-white/85 placeholder:text-white/25 focus:outline-none focus:ring-1 focus:ring-[#C8F169]/40" />
              <div className="flex gap-2 justify-end">
                <Button variant="outline" size="sm" className="text-xs" onClick={() => { setOpenId(null); setDraft(''); }}>Cancel</Button>
                <Button size="sm" disabled={busy || draft.trim().length < 2}
                  onClick={async () => { setBusy(true); await onAction(m.id, 'reply', draft); setBusy(false); setOpenId(null); setDraft(''); }}
                  className="god-btn-gold text-xs gap-1.5"><Send className="h-3.5 w-3.5" /> Send reply</Button>
              </div>
            </div>
          ) : (
            <button onClick={() => { setOpenId(m.id); setDraft(m.adminReply ?? ''); }}
              className="mt-3 text-xs font-semibold text-[#C8F169] hover:underline">{m.status === 'replied' ? 'Reply again' : 'Reply'}</button>
          )}
        </div>
      ))}
    </div>
  );
}
