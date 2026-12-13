'use client';

// Retired: the Founder Year-End Special is sold on the pricing
// section and paywall with a fixed deadline — no popup, no seat
// counter. Kept as a no-op so existing mounts keep compiling.
interface Props {
  region?: 'global' | 'lk';
  onCta?: () => void;
  ctaHref?: string;
}

export default function LaunchPopup(_props: Props) {
  return null;
}
