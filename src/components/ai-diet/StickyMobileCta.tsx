'use client';

// ═══════════════════════════════════════════════════════════════
// STICKY MOBILE BAR (Global /) — Year-End Special Rs 14,900/yr
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import { YEAR_END_OFFER } from '@/lib/year-end-offer';

interface Props {
  onStart: () => void;
}

export default function StickyMobileCta({ onStart }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 90 }}
          animate={{ y: 0 }}
          exit={{ y: 90 }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          className="fixed bottom-0 left-0 right-0 z-50 sm:hidden border-t border-white/10 bg-[#07180F]/95 backdrop-blur-md"
          style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
          role="complementary"
          aria-label="Quick start bar"
        >
          <div className="px-4 pt-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#C8F169]">
                Rs {YEAR_END_OFFER.annual.lkr.toLocaleString('en-US')}/yr · {YEAR_END_OFFER.annual.discountPct}% OFF
              </span>
              <span className="text-white/55">Ends {YEAR_END_OFFER.deadlineShortEn}</span>
            </div>
            <Button onClick={onStart} className="god-btn-gold h-11 w-full rounded-xl text-sm font-bold">
              Get Annual — Rs 14,900 <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
