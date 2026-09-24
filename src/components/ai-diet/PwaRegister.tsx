'use client';

// Registers the service worker in production builds only, so local
// dev never serves stale cached assets. Invisible component.
import { useEffect } from 'react';

export default function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const t = setTimeout(() => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        /* non-fatal: app works fully without the SW */
      });
    }, 1200);
    return () => clearTimeout(t);
  }, []);
  return null;
}
