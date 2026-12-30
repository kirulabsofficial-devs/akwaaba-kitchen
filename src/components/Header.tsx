import type { RefObject } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ShoppingBag, Truck } from 'lucide-react';
import { RESTAURANT_CONFIG } from '../config/restaurantConfig';

interface HeaderProps {
  bagCount: number;
  bagPulseKey: number;
  onOpenBag: () => void;
  bagButtonRef?: RefObject<HTMLButtonElement | null>;
}

export function Header({ bagCount, bagPulseKey, onOpenBag, bagButtonRef }: HeaderProps) {
  const reduced = useReducedMotion();

  return (
    <header className="relative z-30 w-full safe-top">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-10 pt-4 pb-2 flex items-center justify-between gap-3">
        {/* Left: Wordmark + discreet Demo label + Delivery location on desktop */}
        <div className="flex items-center gap-4 min-w-0">
          <a
            href="#top"
            className="flex items-center gap-2 shrink-0 rounded-full focus-visible:outline-offset-4"
            translate="no"
          >
            <span
              className="text-[17px] sm:text-[18px] font-bold tracking-[-0.025em] whitespace-nowrap"
              style={{ color: 'var(--ink)' }}
            >
              {RESTAURANT_CONFIG.name}
            </span>
            {RESTAURANT_CONFIG.demoMode && (
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-[-0.01em]"
                style={{
                  backgroundColor: 'var(--surface-soft)',
                  color: 'var(--muted)',
                }}
              >
                {RESTAURANT_CONFIG.demoLabel}
              </span>
            )}
          </a>

          <div
            className="hidden md:flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap"
            style={{ color: 'var(--muted)' }}
          >
            <Truck className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
            <span>{RESTAURANT_CONFIG.location.deliveryLabel}</span>
          </div>
        </div>

        {/* Right: Desktop links + Circular grey bag button */}
        <div className="flex items-center gap-5 lg:gap-7 shrink-0">
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
            <a
              href="#menu"
              className="text-[14px] font-medium transition-colors duration-150 hover:opacity-100 opacity-75"
              style={{ color: 'var(--ink)' }}
            >
              Menu
            </a>
            <a
              href="#our-story"
              className="text-[14px] font-medium transition-colors duration-150 hover:opacity-100 opacity-75"
              style={{ color: 'var(--ink)' }}
            >
              Our Story
            </a>
            <a
              href="#visit-us"
              className="text-[14px] font-medium transition-colors duration-150 hover:opacity-100 opacity-75"
              style={{ color: 'var(--ink)' }}
            >
              Visit Us
            </a>
          </nav>

          <motion.button
            ref={bagButtonRef}
            key={bagPulseKey}
            type="button"
            onClick={onOpenBag}
            initial={false}
            animate={bagPulseKey > 0 && !reduced ? { scale: [1, 1.18, 0.94, 1] } : undefined}
            transition={{ duration: 0.42, ease: 'easeOut' }}
            aria-label={`Open bag with ${bagCount} ${bagCount === 1 ? 'item' : 'items'}`}
            className="relative w-11 h-11 rounded-full flex items-center justify-center transition-colors duration-150 hover:brightness-95 active:scale-95"
            style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--ink)' }}
          >
            <ShoppingBag className="w-[19px] h-[19px]" strokeWidth={1.75} aria-hidden="true" />
            {bagCount > 0 && (
              <motion.span
                key={`badge-${bagCount}`}
                initial={reduced ? false : { scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                className="absolute -top-0.5 -right-0.5 min-w-[20px] h-[20px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center tabular-price text-[#FFFDF9]"
                style={{ backgroundColor: 'var(--accent-fill)' }}
                aria-hidden="true"
              >
                {bagCount}
              </motion.span>
            )}
          </motion.button>
        </div>
      </div>

      {/* Mobile delivery location + concise links row keeping delivery location always visible */}
      <div className="md:hidden px-4 pb-2 flex items-center justify-between gap-2">
        <div
          className="flex items-center gap-1.5 text-[12.5px] font-medium min-w-0 truncate"
          style={{ color: 'var(--muted)' }}
        >
          <Truck className="w-3.5 h-3.5 shrink-0" strokeWidth={1.65} aria-hidden="true" />
          <span className="truncate">{RESTAURANT_CONFIG.location.deliveryLabel}</span>
        </div>
        <nav aria-label="Mobile quick links" className="flex items-center gap-3.5 shrink-0">
          <a
            href="#menu"
            className="text-[12.5px] font-medium"
            style={{ color: 'var(--ink)' }}
          >
            Menu
          </a>
          <a
            href="#our-story"
            className="text-[12.5px] font-medium"
            style={{ color: 'var(--muted)' }}
          >
            Story
          </a>
          <a
            href="#visit-us"
            className="text-[12.5px] font-medium"
            style={{ color: 'var(--muted)' }}
          >
            Visit
          </a>
        </nav>
      </div>
    </header>
  );
}
