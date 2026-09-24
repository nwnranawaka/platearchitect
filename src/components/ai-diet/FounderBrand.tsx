// ─────────────────────────────────────────────────────────────
// FOUNDER CAMPAIGN BRAND — the ONE component through which the
// supplied leaf-logo asset (public/brand/founder-logo.png, white +
// leaf-green lockup built for dark surfaces) appears anywhere on
// the campaign surface. Never re-typeset the wordmark; always the
// PNG. On light surfaces the lockup sits inside a forest plate so
// the white lettering keeps its contrast (WCAG-safe).
// ─────────────────────────────────────────────────────────────
export default function FounderBrand({
  variant = 'dark',
  className = '',
}: {
  variant?: 'dark' | 'light';
  className?: string;
}) {
  const logo = (
    // intrinsic 360×240 (2x) — rendered h-12/sm:h-14 keeps the ratio and a
    // clearly readable lockup; explicit attrs prevent CLS
    <img
      src="/brand/founder-logo.png"
      alt="Plate Architect — leaf logo"
      width={84}
      height={56}
      className="h-12 w-auto sm:h-14 block"
      draggable={false}
    />
  );
  if (variant === 'light') {
    return (
      <div className={`inline-flex items-center rounded-2xl bg-[#0B2E1F] px-3 py-2 ring-1 ring-[#0B2E1F]/20 ${className}`}>
        {logo}
      </div>
    );
  }
  return <div className={`inline-flex items-center ${className}`}>{logo}</div>;
}
