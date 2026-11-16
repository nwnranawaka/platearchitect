'use client';

// AUDIT 2026-11 (Phase 3.5): the Sinhala pages served <html lang="en">
// because App Router renders <html> once in the root layout. Route groups
// would double-render the whole tree; this tiny effect fixes the document
// language for Sinhala routes instead (suppressHydrationWarning is already
// set on <html> in the root layout).
import { useEffect } from 'react';

export default function SiLang() {
  useEffect(() => {
    document.documentElement.lang = 'si';
    return () => { document.documentElement.lang = 'en'; };
  }, []);
  return null;
}
