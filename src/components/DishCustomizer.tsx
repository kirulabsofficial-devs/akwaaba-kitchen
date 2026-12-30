import { useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
import { ChevronLeft, ChevronRight, ShoppingBag, X } from 'lucide-react';
import { RESTAURANT_CONFIG, getDishSizes } from '../config/restaurantConfig';
import { computeUnitPrice, formatPrice } from '../lib/format';
import type { Dish, ExtraId, ExtraTopping, SizeId } from '../types/restaurant';
import { RollingPrice } from './PriceDisplay';

interface DishCustomizerProps {
  dish: Dish;
  bagCount: number;
  bagButtonRef: RefObject<HTMLButtonElement | null>;
  onOpenBag: () => void;
  onClose: () => void;
  onCommitAdd: (payload: {
    dish: Dish;
    sizeId: SizeId;
    sizeLabel: string;
    extras: ExtraId[];
    unitPrice: number;
    dishRect: DOMRect | null;
  }) => void;
}

// Opposite gentle smile arch (middle extras sit slightly lower than outer extras)
const TOPPING_ARCH_OFFSETS = [-14, 0, 10, 0, -14];

// Natural resting scatter positions (% around the center dish) for each topping's pieces
const SCATTER_SLOTS: Record<ExtraId, Array<{ x: number; y: number; r: number }>> = {
  chicken: [
    { x: -16, y: -15, r: -18 },
    { x: 18, y: -8, r: 24 },
    { x: -2, y: 18, r: 8 },
  ],
  egg: [
    { x: -12, y: 4, r: -10 },
    { x: 16, y: -16, r: 16 },
  ],
  plantain: [
    { x: -22, y: 10, r: -28 },
    { x: 6, y: -20, r: 19 },
    { x: 22, y: 10, r: 35 },
    { x: -6, y: -4, r: -12 },
  ],
  avocado: [
    { x: -18, y: -10, r: -22 },
    { x: 14, y: 14, r: 18 },
    { x: 20, y: -18, r: 40 },
  ],
  shito: [
    { x: 24, y: 18, r: -8 },
    { x: -24, y: -16, r: 12 },
  ],
};

function SlideToBagControl({
  disabled,
  onComplete,
}: {
  disabled?: boolean;
  onComplete: () => void;
}) {
  const reduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const [maxDrag, setMaxDrag] = useState(240);
  const x = useMotionValue(0);
  const [committed, setCommitted] = useState(false);

  useEffect(() => {
    const updateWidth = () => {
      if (!trackRef.current) return;
      const w = trackRef.current.getBoundingClientRect().width;
      setMaxDrag(Math.max(120, w - 62)); // 52px handle + 10px padding
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const labelOpacity = useTransform(x, [0, maxDrag * 0.55], [1, 0]);
  const handleScale = useTransform(x, [0, maxDrag], [1, 1.04]);

  const handleDragEnd = () => {
    if (committed || disabled) return;
    if (x.get() >= maxDrag * 0.72) {
      setCommitted(true);
      onComplete();
    } else {
      x.set(0);
    }
  };

  return (
    <div className="w-full max-w-[360px] mx-auto flex flex-col items-center gap-2.5">
      <div
        ref={trackRef}
        className="relative w-full h-[64px] rounded-full cta-glow flex items-center px-[6px] select-none overflow-hidden"
        aria-hidden={false}
      >
        {/* Centered prompt label */}
        <motion.span
          style={{ opacity: reduced ? 1 : labelOpacity }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none text-[16px] font-semibold tracking-[-0.015em] text-[#FFFDF9]"
        >
          Slide to bag
        </motion.span>

        {/* Right pulsing triple chevrons */}
        <motion.div
          style={{ opacity: reduced ? 0.9 : labelOpacity }}
          className="absolute right-5 flex items-center text-[#FFFDF9] pointer-events-none"
          aria-hidden="true"
        >
          <ChevronRight className="w-4 h-4 -mr-2 chevron-nudge-1" strokeWidth={2.4} />
          <ChevronRight className="w-4 h-4 -mr-2 chevron-nudge-2" strokeWidth={2.4} />
          <ChevronRight className="w-4 h-4 chevron-nudge-3" strokeWidth={2.4} />
        </motion.div>

        {/* Draggable white circular bag handle */}
        <motion.div
          drag={disabled || committed ? false : 'x'}
          dragConstraints={{ left: 0, right: maxDrag }}
          dragElastic={0.04}
          dragMomentum={false}
          style={{ x, scale: handleScale, touchAction: 'none' }}
          onDragEnd={handleDragEnd}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          className="relative z-10 w-[52px] h-[52px] rounded-full bg-[#FFFDF9] flex items-center justify-center cursor-grab active:cursor-grabbing shadow-md"
          role="presentation"
        >
          <ShoppingBag
            className="w-[20px] h-[20px]"
            style={{ color: 'var(--accent-fill)' }}
            strokeWidth={2}
            aria-hidden="true"
          />
        </motion.div>
      </div>

      {/* Explicit accessible button / keyboard alternative required by brief & WCAG */}
      <button
        type="button"
        onClick={() => {
          if (committed || disabled) return;
          setCommitted(true);
          onComplete();
        }}
        className="text-[13px] font-semibold py-1.5 px-4 rounded-full transition-colors duration-150 hover:bg-black/5"
        style={{ color: 'var(--muted)' }}
      >
        Add to bag
      </button>
    </div>
  );
}

export function DishCustomizer({
  dish,
  bagCount,
  bagButtonRef,
  onOpenBag,
  onClose,
  onCommitAdd,
}: DishCustomizerProps) {
  const reduced = useReducedMotion();
  const sizes = useMemo(() => getDishSizes(dish.id), [dish.id]);
  const [sizeId, setSizeId] = useState<SizeId>(sizes[0].id);
  const [selectedExtras, setSelectedExtras] = useState<ExtraId[]>([]);
  const [prevPrice, setPrevPrice] = useState(dish.basePrice);
  const dishStageRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const unitPrice = useMemo(
    () => computeUnitPrice(dish, sizeId, selectedExtras),
    [dish, sizeId, selectedExtras]
  );

  // Track previous price for rolling digit animation direction
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setPrevPrice(unitPrice));
    return () => window.cancelAnimationFrame(id);
  }, [unitPrice]);

  // Escape to close + lock body scroll while open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const toggleExtra = (id: ExtraId) => {
    setSelectedExtras((curr) =>
      curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id]
    );
  };

  const removeExtra = (id: ExtraId) => {
    setSelectedExtras((curr) => curr.filter((x) => x !== id));
  };

  const handleCommit = () => {
    const selectedSize = sizes.find((s) => s.id === sizeId) ?? sizes[0];
    const rect = dishStageRef.current?.getBoundingClientRect() ?? null;
    onCommitAdd({
      dish,
      sizeId: selectedSize.id,
      sizeLabel: selectedSize.label,
      extras: selectedExtras,
      unitPrice,
      dishRect: rect,
    });
  };

  const showExtras = dish.customizable !== false;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Customize ${dish.name}`}
      initial={reduced ? { opacity: 0 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-50 overflow-y-auto sheet-scroll ambient-warm-glow"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      <div className="min-h-full flex flex-col justify-between safe-top safe-bottom">
        {/* Top bar: back chevron, centered dish name, bag on right */}
        <div className="sticky top-0 z-20 px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-3 max-w-[920px] w-full mx-auto">
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Back to menu"
            className="w-11 h-11 rounded-full flex items-center justify-center transition-colors duration-150 hover:bg-black/5"
            style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--ink)' }}
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </button>

          <h2
            className="text-[17px] sm:text-[19px] font-semibold tracking-[-0.02em] text-center truncate min-w-0"
            style={{ color: 'var(--ink)' }}
          >
            {dish.name}
          </h2>

          <button
            ref={bagButtonRef}
            type="button"
            onClick={onOpenBag}
            aria-label={`Open bag with ${bagCount} ${bagCount === 1 ? 'item' : 'items'}`}
            className="relative w-11 h-11 rounded-full flex items-center justify-center transition-colors duration-150 hover:brightness-95"
            style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--ink)' }}
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
            {bagCount > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 min-w-[20px] h-[20px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center text-[#FFFDF9] tabular-price"
                style={{ backgroundColor: 'var(--accent-fill)' }}
                aria-hidden="true"
              >
                {bagCount}
              </span>
            )}
          </button>
        </div>

        {/* Center dish stage + animated flying toppings */}
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-2 sm:py-4">
          <div
            ref={dishStageRef}
            className="relative w-[240px] h-[240px] sm:w-[300px] sm:h-[300px] md:w-[330px] md:h-[330px] flex items-center justify-center"
          >
            <motion.img
              layoutId={`dish-media-${dish.id}`}
              src={dish.image}
              alt={dish.imageAlt}
              width={330}
              height={330}
              draggable={false}
              transition={
                reduced
                  ? { duration: 0.18 }
                  : { type: 'spring', stiffness: 260, damping: 28, mass: 0.9 }
              }
              className="w-full h-full object-contain dish-float-shadow"
            />

            {/* Animated extra topping pieces flying from bottom and bouncing onto the dish */}
            <AnimatePresence>
              {selectedExtras.flatMap((extraId) => {
                const extra = RESTAURANT_CONFIG.extras.find((e) => e.id === extraId);
                if (!extra) return [];
                const slots = SCATTER_SLOTS[extraId];
                return slots.slice(0, extra.pieceCount).map((slot, i) => (
                  <motion.img
                    key={`${extraId}-${i}`}
                    src={extra.image}
                    alt=""
                    aria-hidden="true"
                    width={extra.pieceSizePx}
                    height={extra.pieceSizePx}
                    initial={
                      reduced
                        ? { opacity: 0, scale: 0.8 }
                        : {
                            opacity: 0,
                            x: `${slot.x * 0.6}%`,
                            y: 230,
                            scale: 0.55,
                            rotate: slot.r - 45,
                          }
                    }
                    animate={{
                      opacity: 1,
                      x: `${slot.x}%`,
                      y: `${slot.y}%`,
                      scale: 1,
                      rotate: slot.r,
                    }}
                    exit={
                      reduced
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.4, y: 120, rotate: slot.r + 30 }
                    }
                    transition={
                      reduced
                        ? { duration: 0.16 }
                        : {
                            type: 'spring',
                            stiffness: 320,
                            damping: 19,
                            mass: 0.85,
                            delay: i * 0.06,
                          }
                    }
                    className="absolute pointer-events-none object-contain topping-shadow"
                    style={{
                      width: `${extra.pieceSizePx}px`,
                      height: `${extra.pieceSizePx}px`,
                      left: '50%',
                      top: '50%',
                      marginLeft: `-${extra.pieceSizePx / 2}px`,
                      marginTop: `-${extra.pieceSizePx / 2}px`,
                    }}
                  />
                ));
              })}
            </AnimatePresence>
          </div>

          {/* Rolling live price */}
          <div className="mt-3 sm:mt-4">
            <RollingPrice amount={unitPrice} previousAmount={prevPrice} />
          </div>

          <p
            className="mt-1.5 max-w-[44ch] text-center text-[13.5px] leading-relaxed copy-pretty"
            style={{ color: 'var(--muted)' }}
          >
            {dish.shortIngredients}
          </p>

          {/* Circular size selector: black circle with white text when active */}
          <div
            role="radiogroup"
            aria-label="Choose portion size"
            className="mt-5 flex items-center justify-center gap-3.5"
          >
            {sizes.map((size) => {
              const active = size.id === sizeId;
              return (
                <button
                  key={size.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSizeId(size.id)}
                  className="relative w-[76px] h-[76px] sm:w-[82px] sm:h-[82px] rounded-full flex flex-col items-center justify-center text-center transition-colors duration-150"
                  style={{
                    color: active ? '#FFFDF9' : 'var(--ink)',
                    backgroundColor: active ? 'transparent' : 'var(--surface-soft)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="custom-size-circle"
                      transition={reduced ? { duration: 0.14 } : { type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-full"
                      style={{ backgroundColor: 'var(--ink)' }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 text-[13.5px] font-semibold leading-tight">
                    {size.label}
                  </span>
                  <span
                    className="relative z-10 text-[11px] font-medium mt-0.5 tabular-price"
                    style={{
                      color: active ? 'rgba(255,253,249,0.75)' : 'var(--muted)',
                    }}
                  >
                    {size.priceDelta > 0 ? `+${formatPrice(size.priceDelta)}` : size.note}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Opposite-arched extra toppings row */}
          {showExtras && (
            <div className="mt-6 sm:mt-7 w-full max-w-[520px]">
              <p
                className="text-center text-[13px] font-medium mb-5"
                style={{ color: 'var(--muted)' }}
              >
                Tap to add. {formatPrice(RESTAURANT_CONFIG.extras[0]?.price ?? 5)} each.
              </p>

              <div className="grid grid-cols-5 gap-1.5 sm:gap-3 px-1 items-start">
                {RESTAURANT_CONFIG.extras.map((extra: ExtraTopping, idx) => {
                  const active = selectedExtras.includes(extra.id);
                  const archY = TOPPING_ARCH_OFFSETS[idx] ?? 0;

                  return (
                    <div
                      key={extra.id}
                      style={{ transform: `translateY(${archY}px)` }}
                      className="relative flex flex-col items-center"
                    >
                      <button
                        type="button"
                        onClick={() => toggleExtra(extra.id)}
                        aria-pressed={active}
                        aria-label={`${extra.label}, ${formatPrice(extra.price)}${
                          active ? ', added — press to remove' : ''
                        }`}
                        className="relative w-[56px] h-[56px] sm:w-[66px] sm:h-[66px] rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95"
                        style={{
                          backgroundColor: active ? '#FFFDF9' : 'rgba(255,253,249,0.7)',
                          boxShadow: active
                            ? '0 0 0 2.5px var(--accent), 0 12px 24px -8px rgba(233,70,26,0.35)'
                            : '0 6px 14px rgba(34,32,30,0.08)',
                        }}
                      >
                        <img
                          src={extra.image}
                          alt=""
                          width={52}
                          height={52}
                          draggable={false}
                          className="w-[42px] h-[42px] sm:w-[50px] sm:h-[50px] object-contain topping-shadow"
                        />

                        {/* Count badge when active */}
                        {active && (
                          <motion.span
                            initial={reduced ? false : { scale: 0.4 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                            className="absolute -top-1 -left-1 w-[20px] h-[20px] rounded-full text-[11px] font-bold flex items-center justify-center text-[#FFFDF9] tabular-price"
                            style={{ backgroundColor: 'var(--accent-fill)' }}
                            aria-hidden="true"
                          >
                            1
                          </motion.span>
                        )}
                      </button>

                      {/* Small dedicated remove control when active */}
                      {active && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeExtra(extra.id);
                          }}
                          aria-label={`Remove ${extra.label}`}
                          className="absolute -top-1.5 right-0 sm:right-1 w-6 h-6 rounded-full flex items-center justify-center bg-[#22201E] text-[#FFFDF9] shadow-sm hover:scale-105 transition-transform"
                        >
                          <X className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />
                        </button>
                      )}

                      <span
                        className="mt-2 text-[11px] sm:text-[12px] font-medium text-center leading-tight"
                        style={{ color: active ? 'var(--ink)' : 'var(--muted)' }}
                      >
                        {extra.shortLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Slide-to-Bag bar */}
        <div className="px-4 pt-5 pb-3">
          <SlideToBagControl onComplete={handleCommit} />
        </div>
      </div>
    </motion.div>
  );
}
