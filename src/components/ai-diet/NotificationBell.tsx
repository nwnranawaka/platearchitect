'use client';

// ── NOTIFICATION BELL — in-app notification center (dashboard header) ──
// Materializes today's tasks + achievements server-side on open, shows the
// unread badge, and supports mark-all-read. Water glasses and steps are
// passed from the device's own trackers (localStorage) so achievement
// checks reflect what the user actually did today.
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell } from 'lucide-react';

interface NotificationRow {
  id: string; kind: string; title: string; body: string;
  icon: string; readAt: string | null; createdAt: string;
}

export default function NotificationBell({ profileId, waterL }: { profileId: string; waterL: number }) {
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const ctxQuery = useCallback(() => {
    let steps = 0, glasses = 0;
    const today = new Date().toISOString().slice(0, 10);
    try {
      steps = Number(localStorage.getItem(`coach-steps-${today}`) ?? 0);
      glasses = Number(localStorage.getItem(`coach-water-${today}`) ?? 0);
    } catch { /* private mode */ }
    return `steps=${steps}&glasses=${glasses}&waterL=${waterL}`;
  }, [waterL]);

  const load = useCallback(async () => {
    try {
      const j = await fetch(`/api/notifications?profileId=${profileId}&hasPlan=1&${ctxQuery()}`).then((r) => r.json());
      setRows(j.notifications ?? []);
      setUnread(j.unread ?? 0);
    } catch { /* offline — badge stays as-is */ }
  }, [profileId, ctxQuery]);

  useEffect(() => {
    const t = setTimeout(() => load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const markAll = async () => {
    try {
      const j = await fetch('/api/notifications', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      }).then((r) => r.json());
      setRows(j.notifications ?? []);
      setUnread(j.unread ?? 0);
    } catch { /* ignore */ }
  };

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 60) return `${Math.max(1, m)}m ago`;
    if (m < 1440) return `${Math.floor(m / 60)}h ago`;
    return `${Math.floor(m / 1440)}d ago`;
  };

  return (
    <>
      <button onClick={() => setOpen((v) => !v)} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        title="Notifications"
        className="relative h-11 w-11 flex items-center justify-center rounded-xl text-white/55 hover:text-white hover:bg-white/5 transition-colors">
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C8F169] text-black text-[10px] font-black flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
            className="fixed z-50 top-16 right-3 sm:right-6 w-[min(360px,calc(100vw-24px))] rounded-3xl border border-white/10 bg-[#0B2416]/95 backdrop-blur-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
              <div className="font-bold text-sm text-white">Notifications</div>
              {unread > 0 && (
                <button onClick={markAll} className="text-[11px] text-[#C8F169] hover:underline">Mark all read</button>
              )}
            </div>
            <div className="max-h-[380px] overflow-y-auto god-scrollbar">
              {rows.length === 0 && (
                <div className="px-4 py-8 text-center text-xs text-white/35">
                  Nothing yet — your daily tasks and achievements land here.
                </div>
              )}
              {rows.map((n) => (
                <div key={n.id}
                  className={`px-4 py-3 border-b border-white/5 flex gap-3 items-start ${n.readAt ? 'opacity-60' : 'bg-[#C8F169]/[0.04]'}`}>
                  <span className="text-lg shrink-0 mt-0.5">{n.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs font-bold truncate ${n.kind === 'achievement' ? 'text-[#C8F169]' : 'text-white/85'}`}>{n.title}</span>
                      {n.kind === 'achievement' && <span className="text-[8px] font-black bg-[#C8F169] text-[#0A2415] rounded px-1 py-px uppercase">win</span>}
                    </div>
                    {n.body && <div className="text-[11px] text-white/50 leading-snug mt-0.5">{n.body}</div>}
                    <div className="text-[9px] text-white/25 font-mono mt-1">{timeAgo(n.createdAt)}</div>
                  </div>
                  {!n.readAt && <span className="w-2 h-2 rounded-full bg-[#C8F169] shrink-0 mt-1.5" />}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
