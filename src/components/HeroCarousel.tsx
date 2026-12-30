import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import {
  AnimatePresence,
  MotionValue,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Flame } from 'lucide-react';
import { HERO_CATEGORIES, RESTAURANT_CONFIG } from '../config/restaurantConfig';
import type { Dish, HeroCategoryId } from '../types/restaurant';
import { PriceTag } from './PriceDisplay';

interface HeroCarouselProps {
  activeCategory: HeroCategoryId;
  activeDishId: string;
  onSelectCategory: (category: HeroCategoryId) => void;
  onSelectDishId: (dishId: string) => void;
  onCustomize: (dish: Dish) => void;
  isCustomizerOpen: boolean;
}

/** Apple-style exponential decay momentum projection */
function projectVelocity(velocityPxPerSec: number, decelerationRate = 0.994): number {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

/** Shortest signed distance from continuous `pos` to `index` on a circular ring of length `total` */
function wrapDelta(index: number, pos: number, total: number): number {
  let d = (index - pos) % total;
  if (d > total / 2) d -= total;
  if (d <= -total / 2) d += total;
  return d;
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

const ARCH_OFFSETS_PX = [10, -4, -4, 10];

interface CarouselSlideProps {
  dish: Dish;
  index: number;
  total: number;
  trackPos: MotionValue<number>;
  slotGap: number;
  sideScale: number;
  arcDrop: number;
  reduced: boolean;
  isCurrent: boolean;
  isCustomizerOpen: boolean;
  onTapDish: () => void;
}

function CarouselSlide({
  dish,
  index,
  total,
  trackPos,
  slotGap,
  sideScale,
  arcDrop,
  reduced,
  isCurrent,
  isCustomizerOpen,
  onTapDish,
}: CarouselSlideProps) {
  const rel = useTransform(trackPos, (pos) => wrapDelta(index, pos, total));

  // Smooth continuous plate travel across the tabletop — zero popping, zero vanishing
  const x = useTransform(rel, (d) => d * slotGap);
  const y = useTransform(rel, (d) => {
    const a = Math.min(Math.abs(d), 2.2);
    // Gentle lazy-Susan curve: center sits highest, neighboring plates arc softly down
    return reduced ? 0 : Math.pow(a, 1.35) * arcDrop;
  });
  const scale = useTransform(rel, [-2, -1, 0, 1, 2], [
    sideScale * 0.78,
    sideScale,
    1,
    sideScale,
    sideScale * 0.78,
  ]);
  const rotate = useTransform(rel, [-2, -1, 0, 1, 2], reduced
    ? [0, 0, 0, 0, 0]
    : [-26, -15, 0, 15, 26]);
  // Stay fully solid across center & peeking neighbors; only fade once past the viewport edge
  const opacity = useTransform(rel, [-2.25, -1.65, -1, 0, 1, 1.65, 2.25], [
    0,
    0.84,
    0.94,
    1,
    0.94,
    0.84,
    0,
  ]);
  const zIndex = useTransform(rel, (d) => Math.round(30 - Math.min(Math.abs(d), 3) * 10));
  const pointerEvents = useTransform(rel, (d) => (Math.abs(d) < 1.35 ? 'auto' : 'none'));

  // Hide the underlying duplicate image only while its shared-element clone lives in DishCustomizer
  const hiddenForModal = isCurrent && isCustomizerOpen;

  return (
    <motion.div
      style={{
        x,
        y,
        scale,
        rotate,
        opacity: hiddenForModal ? 0 : opacity,
        zIndex,
        pointerEvents,
        willChange: 'transform',
      }}
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[262px] h-[262px] sm:w-[325px] sm:h-[325px] lg:w-[365px] lg:h-[365px] xl:w-[392px] xl:h-[392px] flex items-center justify-center"
    >
      <button
        type="button"
        onClick={onTapDish}
        aria-label={isCurrent ? `Customize ${dish.name}` : `Slide to ${dish.name}`}
        tabIndex={isCurrent ? 0 : -1}
        className="w-full h-full flex items-center justify-center rounded-full focus-visible:outline-offset-4"
        style={{ cursor: 'inherit' }}
      >
        {isCurrent && !isCustomizerOpen ? (
          <motion.img
            layoutId={`dish-media-${dish.id}`}
            src={dish.image}
            alt={dish.imageAlt}
            width={392}
            height={392}
            fetchPriority="high"
            decoding="sync"
            draggable={false}
            transition={
              reduced
                ? { duration: 0.18 }
                : { type: 'spring', stiffness: 260, damping: 28, mass: 0.9 }
            }
            className="w-full h-full object-contain dish-float-shadow pointer-events-none select-none"
          />
        ) : (
          <img
            src={dish.image}
            alt=""
            width={392}
            height={392}
            decoding="sync"
            draggable={false}
            className="w-full h-full object-contain dish-float-shadow pointer-events-none select-none"
          />
        )}
      </button>
    </motion.div>
  );
}

export function HeroCarousel({
  activeCategory,
  activeDishId,
  onSelectCategory,
  onSelectDishId,
  onCustomize,
  isCustomizerOpen,
}: HeroCarouselProps) {
  const reduced = Boolean(useReducedMotion());
  const allHeroDishes = useMemo(
    () => RESTAURANT_CONFIG.dishes.filter((d) => d.featuredInHero !== false),
    []
  );
  const total = allHeroDishes.length;

  const activeGlobalIndex = useMemo(() => {
    const idx = allHeroDishes.findIndex((d) => d.id === activeDishId);
    return idx >= 0 ? idx : 0;
  }, [allHeroDishes, activeDishId]);

  const currentDish = allHeroDishes[activeGlobalIndex] ?? RESTAURANT_CONFIG.dishes[0];

  // Single continuous MotionValue drives every plate simultaneously along the circular track
  const trackPos = useMotionValue(activeGlobalIndex);
  const targetPosRef = useRef<number>(activeGlobalIndex);
  const animRef = useRef<{ stop: () => void } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [isDragging, setIsDragging] = useState(false);

  // Responsive spacing so neighboring plates always peek cleanly & partially cropped at edges
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => setStageWidth(el.getBoundingClientRect().width || window.innerWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(() => {
    if (stageWidth < 640) {
      // Mobile: crisp cropped peek of neighboring plates at left & right edges
      return { slotGap: Math.max(230, stageWidth * 0.65), sideScale: 0.66, arcDrop: 14 };
    }
    if (stageWidth < 1024) {
      return { slotGap: Math.min(470, stageWidth * 0.48), sideScale: 0.74, arcDrop: 20 };
    }
    // Desktop: oversized center dish with neighbors partially cropped at viewport edges
    return { slotGap: Math.min(640, stageWidth * 0.47), sideScale: 0.79, arcDrop: 24 };
  }, [stageWidth]);

  const snapToIndex = useCallback(
    (targetPos: number, releaseVelocitySlidesPerSec = 0) => {
      animRef.current?.stop();
      const rounded = Math.round(targetPos);
      targetPosRef.current = rounded;
      const nextDish = allHeroDishes[mod(rounded, total)];
      if (nextDish && nextDish.id !== activeDishId) {
        onSelectDishId(nextDish.id);
      }
      if (reduced) {
        trackPos.set(rounded);
        return;
      }
      animRef.current = animate(trackPos, rounded, {
        type: 'spring',
        stiffness: 230,
        damping: 27,
        mass: 0.9,
        velocity: releaseVelocitySlidesPerSec,
      });
    },
    [allHeroDishes, total, activeDishId, onSelectDishId, reduced, trackPos]
  );

  // Smoothly roll along the shortest circular path when category tab or external selection changes
  useEffect(() => {
    // Do not interrupt an active drag or velocity-handoff spring targeting this exact dish
    if (Math.abs(wrapDelta(activeGlobalIndex, targetPosRef.current, total)) < 0.01) {
      return;
    }
    const curr = trackPos.get();
    const delta = wrapDelta(activeGlobalIndex, curr, total);
    if (Math.abs(delta) < 0.004) return;
    const target = curr + delta;
    targetPosRef.current = Math.round(target);
    animRef.current?.stop();
    if (reduced) {
      trackPos.set(target);
      return;
    }
    animRef.current = animate(trackPos, target, {
      type: 'spring',
      stiffness: 215,
      damping: 26,
      mass: 0.92,
    });
  }, [activeGlobalIndex, total, reduced, trackPos]);

  useEffect(() => {
    return () => {
      animRef.current?.stop();
    };
  }, []);

  const stepBy = useCallback(
    (delta: number) => {
      const target = Math.round(trackPos.get()) + delta;
      snapToIndex(target, delta * 0.6);
    },
    [trackPos, snapToIndex]
  );

  const jumpToGlobalIndex = useCallback(
    (targetIdx: number) => {
      const curr = trackPos.get();
      const delta = wrapDelta(targetIdx, curr, total);
      if (Math.abs(delta) < 0.01) {
        onCustomize(allHeroDishes[targetIdx]);
        return;
      }
      snapToIndex(curr + delta, Math.sign(delta) * 0.5);
    },
    [trackPos, total, snapToIndex, onCustomize, allHeroDishes]
  );

  // 1:1 Pointer drag tracking + velocity handoff (interruptible even mid-spring!)
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startPos: number;
    moved: boolean;
    samples: Array<{ x: number; t: number }>;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startPos: 0,
    moved: false,
    samples: [],
  });

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Stop any running spring cleanly at its exact live on-screen position (Apple interruptibility)
    animRef.current?.stop();
    const currentPos = trackPos.get();
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPos: currentPos,
      moved: false,
      samples: [{ x: e.clientX, t: performance.now() }],
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.moved && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 12) {
      // Allow vertical page scroll on touch devices
      st.active = false;
      setIsDragging(false);
      snapToIndex(Math.round(trackPos.get()), 0);
      return;
    }
    if (!st.moved && Math.abs(dx) > 7) {
      st.moved = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Safe fallback if pointer already released
      }
    }
    if (!st.moved) return;
    // 1:1 physical slide ratio across the stage gap
    const nextPos = st.startPos - dx / layout.slotGap;
    trackPos.set(nextPos);
    const now = performance.now();
    st.samples.push({ x: e.clientX, t: now });
    if (st.samples.length > 6) st.samples.shift();
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    st.active = false;
    setIsDragging(false);

    if (!st.moved) {
      // Let inner button click decide (customize center dish OR slide peeking neighbor)
      return;
    }

    let vxPxPerSec = 0;
    if (st.samples.length >= 2) {
      const first = st.samples[0];
      const last = st.samples[st.samples.length - 1];
      const dt = Math.max(16, last.t - first.t);
      vxPxPerSec = ((last.x - first.x) / dt) * 1000;
    }

    const slideVelocity = -vxPxPerSec / layout.slotGap;
    const projectedPx = -projectVelocity(vxPxPerSec, 0.992);
    const projectedPos = trackPos.get() + projectedPx / layout.slotGap;

    // Gentle flick bias so even a crisp short swipe reliably advances one plate
    let target = Math.round(projectedPos);
    const startRounded = Math.round(st.startPos);
    if (target === startRounded && Math.abs(vxPxPerSec) > 220) {
      target = startRounded + (vxPxPerSec < 0 ? 1 : -1);
    }

    // Clamp max fling to 2 plates so it always feels grounded and readable
    target = Math.max(startRounded - 2, Math.min(startRounded + 2, target));
    snapToIndex(target, slideVelocity);
  };

  // Prevent accidental click-to-customize right after completing a drag swipe
  const handleSlideTap = useCallback(
    (idx: number) => {
      if (dragRef.current.moved) {
        dragRef.current.moved = false;
        return;
      }
      if (idx === activeGlobalIndex) {
        onCustomize(allHeroDishes[idx]);
      } else {
        jumpToGlobalIndex(idx);
      }
    },
    [activeGlobalIndex, onCustomize, allHeroDishes, jumpToGlobalIndex]
  );

  // Smooth horizontal trackpad / mouse-wheel paging
  const wheelLockRef = useRef(0);
  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 20) {
      const now = performance.now();
      if (now - wheelLockRef.current < 360) return;
      wheelLockRef.current = now;
      stepBy(e.deltaX > 0 ? 1 : -1);
    }
  };

  const spiceDots =
    currentDish.spiceLevel === 'Spicy'
      ? 3
      : currentDish.spiceLevel === 'Medium'
        ? 2
        : currentDish.spiceLevel === 'Mild'
          ? 1
          : 0;

  return (
    <section
      id="top"
      aria-label="Featured Ghanaian dishes"
      className="relative w-full overflow-x-clip pt-1 sm:pt-3 pb-10 sm:pb-12 ambient-warm-glow"
    >
      {/* Headline */}
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 text-center">
        <h1 className="heading-balance text-[clamp(1.95rem,4.6vw,3.15rem)] leading-[1.06] tracking-[-0.03em] font-semibold">
          <span style={{ color: 'var(--ink)' }}>Craving?</span>{' '}
          <span className="font-light" style={{ color: 'var(--muted-display)' }}>
            Pick &amp; slide.
          </span>
        </h1>
      </div>

      {/* Gentle upward-curved row of 4 circular category thumbnails */}
      <div
        role="tablist"
        aria-label="Dish categories"
        className="mx-auto mt-3 sm:mt-4 max-w-[380px] sm:max-w-[500px] px-3 sm:px-4 grid grid-cols-4 gap-1 sm:gap-4 items-start"
      >
        {HERO_CATEGORIES.map((cat, idx) => {
          const isActive = cat.id === activeCategory;
          const archY = ARCH_OFFSETS_PX[idx] ?? 0;

          return (
            <motion.button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectCategory(cat.id as HeroCategoryId)}
              initial={false}
              animate={{
                y: isActive ? archY - (reduced ? 0 : 10) : archY,
              }}
              transition={reduced ? { duration: 0.15 } : { type: 'spring', stiffness: 360, damping: 28 }}
              className="group min-w-0 flex flex-col items-center gap-1 sm:gap-1.5 py-1.5 px-0.5 rounded-2xl focus-visible:outline-offset-2"
            >
              <span
                className="relative w-[50px] h-[50px] sm:w-[60px] sm:h-[60px] rounded-full flex items-center justify-center transition-opacity duration-200"
                style={{ opacity: isActive ? 1 : 0.56 }}
              >
                <img
                  src={cat.thumbnail}
                  alt=""
                  width={60}
                  height={60}
                  decoding="sync"
                  className={`w-full h-full object-contain dish-thumb-shadow transition-transform duration-200 ${
                    isActive
                      ? 'scale-[1.12]'
                      : 'scale-95 saturate-[0.72] group-hover:opacity-100 group-hover:scale-100'
                  }`}
                  draggable={false}
                />
              </span>
              <span
                className="relative text-[10.5px] sm:text-[12px] font-semibold leading-tight text-center transition-colors duration-150"
                style={{ color: isActive ? 'var(--ink)' : 'var(--muted)' }}
              >
                {cat.label}
                {isActive && (
                  <motion.span
                    layoutId="hero-cat-underline"
                    transition={reduced ? { duration: 0.15 } : { type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute left-1/2 -translate-x-1/2 -bottom-1.5 h-[2.5px] w-6 rounded-full"
                    style={{ backgroundColor: 'var(--accent)' }}
                    aria-hidden="true"
                  />
                )}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Continuous physical dish carousel stage */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            stepBy(1);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            stepBy(-1);
          }
        }}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured Ghanaian dishes carousel. Drag, swipe, or use left and right arrow keys to slide between dishes."
        style={{ touchAction: 'pan-y' }}
        className={`relative mt-2 sm:mt-3 w-full h-[270px] sm:h-[330px] lg:h-[365px] xl:h-[395px] overflow-x-clip select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* All hero dishes mounted on one continuous rotating/sliding track */}
        {allHeroDishes.map((dish, idx) => (
          <CarouselSlide
            key={dish.id}
            dish={dish}
            index={idx}
            total={total}
            trackPos={trackPos}
            slotGap={layout.slotGap}
            sideScale={layout.sideScale}
            arcDrop={layout.arcDrop}
            reduced={reduced}
            isCurrent={idx === activeGlobalIndex}
            isCustomizerOpen={isCustomizerOpen}
            onTapDish={() => handleSlideTap(idx)}
          />
        ))}

        {/* Arrow buttons positioned cleanly in open whitespace between center and peeking dishes */}
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => stepBy(-1)}
          aria-label="Previous dish"
          className="hidden sm:flex absolute left-[24%] md:left-[26%] lg:left-[calc(50%-252px)] top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full items-center justify-center transition-colors duration-150 hover:bg-[#FFFDF9]"
          style={{
            backgroundColor: 'rgba(255, 253, 249, 0.88)',
            color: 'var(--ink)',
            boxShadow: '0 8px 20px rgba(34,32,30,0.09)',
          }}
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={1.8} aria-hidden="true" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => stepBy(1)}
          aria-label="Next dish"
          className="hidden sm:flex absolute right-[24%] md:right-[26%] lg:right-[calc(50%-252px)] top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full items-center justify-center transition-colors duration-150 hover:bg-[#FFFDF9]"
          style={{
            backgroundColor: 'rgba(255, 253, 249, 0.88)',
            color: 'var(--ink)',
            boxShadow: '0 8px 20px rgba(34,32,30,0.09)',
          }}
        >
          <ChevronRight className="w-5 h-5" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      {/* Dish pagination dots synced to continuous circular track */}
      <div className="mt-1 flex items-center justify-center gap-1.5" aria-label="Dish selector dots">
        {allHeroDishes.map((dish, idx) => {
          const active = idx === activeGlobalIndex;
          return (
            <button
              key={dish.id}
              type="button"
              onClick={() => jumpToGlobalIndex(idx)}
              aria-label={`Slide to ${dish.name}`}
              aria-pressed={active}
              className="h-2 rounded-full transition-[width,background-color] duration-200"
              style={{
                width: active ? '22px' : '7px',
                backgroundColor: active ? 'var(--accent)' : 'rgba(34,32,30,0.18)',
              }}
            />
          );
        })}
      </div>

      {/* Centered dish metadata */}
      <div className="mx-auto max-w-[440px] px-4 mt-2.5 text-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`info-${currentDish.id}`}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <h2
              className="text-[21px] sm:text-[25px] font-semibold tracking-[-0.025em] leading-tight"
              style={{ color: 'var(--ink)' }}
            >
              {currentDish.name}
            </h2>
            <p
              className="mt-1 text-[13.5px] sm:text-[14.5px] leading-snug copy-pretty"
              style={{ color: 'var(--muted)' }}
            >
              {currentDish.shortIngredients}
            </p>
            <div
              className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12.5px] font-medium"
              style={{ color: 'var(--muted)' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--accent)' }}
                  aria-hidden="true"
                />
                <span style={{ color: 'var(--ink)' }} className="font-semibold tabular-price">
                  {currentDish.ratingDemo.toFixed(1)}
                </span>
                <span>demo rating</span>
              </span>

              <span className="inline-flex items-center gap-1 tabular-price">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.7} aria-hidden="true" />
                {currentDish.prepMinutes} min
              </span>

              <span className="inline-flex items-center gap-1">
                <Flame
                  className="w-3.5 h-3.5"
                  strokeWidth={1.7}
                  style={{ color: spiceDots >= 2 ? 'var(--accent-text)' : 'var(--muted)' }}
                  aria-hidden="true"
                />
                {currentDish.spiceLevel}
              </span>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Primary pill CTA: Make it yours | GH₵XX | (→) */}
        <div className="mt-4 sm:mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => onCustomize(currentDish)}
            className="cta-glow w-full max-w-[336px] sm:max-w-[352px] h-[58px] sm:h-[60px] rounded-full pl-6 sm:pl-7 pr-2 flex items-center justify-between text-[#FFFDF9]"
          >
            <span className="text-[16px] font-semibold tracking-[-0.015em]">Make it yours</span>
            <span className="flex items-center gap-3.5">
              <PriceTag amount={currentDish.basePrice} size="md" inverted />
              <span
                className="w-[44px] h-[44px] rounded-full flex items-center justify-center bg-[#FFFDF9] shrink-0"
                style={{ color: 'var(--accent-fill)' }}
                aria-hidden="true"
              >
                <ArrowRight className="w-[18px] h-[18px]" strokeWidth={2.2} />
              </span>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
