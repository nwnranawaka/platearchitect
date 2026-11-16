// ─────────────────────────────────────────────────────────────
// EMAIL IDENTITY — one human, one account.
// Canonical form: lowercase + Gmail dot-insensitive local part
// (Google treats n.w.x@gmail.com ≡ nwx@gmail.com — the same
// mailbox — so logging in via Google vs typing the address must
// resolve to the same profile).
// ─────────────────────────────────────────────────────────────
export function normalizeEmail(email: string): string {
  const e = email.trim().toLowerCase();
  const at = e.lastIndexOf('@');
  if (at < 1) return e;
  const domain = e.slice(at + 1);
  const local = e.slice(0, at);
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    return `${local.replace(/\./g, '')}@gmail.com`;
  }
  return e;
}

// AUDIT 2026-11 (XSS hardening): the old `/[^\s@]+@[^\s@]+\./` pattern
// accepted `<`, `>`, quotes and spaces in the local part — an
// "email" like `"<img src=x onerror=…>@a.b"` flowed into the unsubscribe
// HTML page unescaped. Strict ASCII shape; any legacy address that fails
// this simply re-enters it at signup.
export const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
