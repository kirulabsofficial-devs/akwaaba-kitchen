import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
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
function projectVelocity(velocityPxPerSec: number, decelerationRate = 0.996): number {
  return (velocityPxPerSec / 1000) * decelerationRate / (1 - decelerationRate);
}

const ARCH_OFFSETS_PX = [10, -4, -4, 10];

export function HeroCarousel({
  activeCategory,
  activeDishId,
  onSelectCategory,
  onSelectDishId,
  onCustomize,
  isCustomizerOpen,
}: HeroCarouselProps) {
  const reduced = useReducedMotion();
  const categoryDishes = useMemo(
    () =>
      RESTAURANT_CONFIG.dishes.filter(
        (d) => d.category === activeCategory && d.featuredInHero !== false
      ),
    [activeCategory]
  );

  const activeIndex = useMemo(() => {
    const idx = categoryDishes.findIndex((d) => d.id === activeDishId);
    return idx >= 0 ? idx : 0;
  }, [categoryDishes, activeDishId]);

  const allHeroDishes = useMemo(
    () => RESTAURANT_CONFIG.dishes.filter((d) => d.featuredInHero !== false),
    []
  );

  const currentDish = categoryDishes[activeIndex] ?? RESTAURANT_CONFIG.dishes[0];
  const globalIndex = allHeroDishes.findIndex((d) => d.id === currentDish.id);

  // Always show two visually distinct neighboring dishes peeking at the left & right edges
  const prevDish = useMemo(() => {
    if (categoryDishes.length >= 3) {
      return categoryDishes[(activeIndex - 1 + categoryDishes.length) % categoryDishes.length];
    }
    if (allHeroDishes.length > 1) {
      return allHeroDishes[(globalIndex - 1 + allHeroDishes.length) % allHeroDishes.length];
    }
    return null;
  }, [categoryDishes, activeIndex, allHeroDishes, globalIndex]);

  const nextDish = useMemo(() => {
    if (categoryDishes.length >= 3) {
      return categoryDishes[(activeIndex + 1) % categoryDishes.length];
    }
    if (allHeroDishes.length > 2) {
      const candidate = allHeroDishes[(globalIndex + 1) % allHeroDishes.length];
      if (candidate.id !== prevDish?.id && candidate.id !== currentDish.id) return candidate;
      return allHeroDishes[(globalIndex + 2) % allHeroDishes.length];
    }
    return null;
  }, [categoryDishes, activeIndex, allHeroDishes, globalIndex, prevDish, currentDish.id]);

  const [direction, setDirection] = useState(1);
  const [isDragging, setIsDragging] = useState(false);

  const rawDragX = useMotionValue(0);
  const smoothX = useSpring(rawDragX, { stiffness: 320, damping: 32, mass: 0.85 });
  const dragRotate = useTransform(smoothX, [-260, 0, 260], [-12, 0, 12]);
  const dragScale = useTransform(smoothX, [-260, 0, 260], [0.95, 1, 0.95]);

  // Reset drag spring whenever dish changes cleanly
  useEffect(() => {
    rawDragX.set(0);
  }, [activeDishId, rawDragX]);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    moved: boolean;
    samples: Array<{ x: number; t: number }>;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    moved: false,
    samples: [],
  });

  const stepDish = (delta: number) => {
    if (categoryDishes.length <= 1) return;
    setDirection(delta >= 0 ? 1 : -1);
    const nextIdx = (activeIndex + delta + categoryDishes.length) % categoryDishes.length;
    onSelectDishId(categoryDishes[nextIdx].id);
  };

  const jumpToDish = (target: Dish, dir: number) => {
    setDirection(dir);
    if (target.category !== activeCategory) {
      onSelectCategory(target.category as HeroCategoryId);
    }
    onSelectDishId(target.id);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      samples: [{ x: e.clientX, t: performance.now() }],
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.moved && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 12) {
      // Let vertical page scroll take over
      st.active = false;
      setIsDragging(false);
      rawDragX.set(0);
      return;
    }
    if (Math.abs(dx) > 8) st.moved = true;
    const resisted = categoryDishes.length <= 1 ? dx * 0.25 : dx * 0.92;
    rawDragX.set(resisted);
    const now = performance.now();
    st.samples.push({ x: e.clientX, t: now });
    if (st.samples.length > 5) st.samples.shift();
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st.active) return;
    st.active = false;
    setIsDragging(false);
    const dx = e.clientX - st.startX;

    let velocity = 0;
    if (st.samples.length >= 2) {
      const first = st.samples[0];
      const last = st.samples[st.samples.length - 1];
      const dt = Math.max(16, last.t - first.t);
      velocity = ((last.x - first.x) / dt) * 1000;
    }

    const projected = dx + projectVelocity(velocity, 0.992);
    if (!st.moved) {
      rawDragX.set(0);
      onCustomize(currentDish);
      return;
    }

    if (categoryDishes.length > 1 && (projected < -110 || dx < -72)) {
      stepDish(1);
    } else if (categoryDishes.length > 1 && (projected > 110 || dx > 72)) {
      stepDish(-1);
    } else {
      rawDragX.set(0);
    }
  };

  const wheelLockRef = useRef(0);
  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 22) {
      const now = performance.now();
      if (now - wheelLockRef.current < 420) return;
      wheelLockRef.current = now;
      stepDish(e.deltaX > 0 ? 1 : -1);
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
                style={{
                  opacity: isActive ? 1 : 0.56,
                }}
              >
                <img
                  src={cat.thumbnail}
                  alt=""
                  width={60}
                  height={60}
                  decoding="sync"
                  className={`w-full h-full object-contain dish-thumb-shadow transition-transform duration-200 ${isActive ? 'scale-[1.12]' : 'scale-95 saturate-[0.72] group-hover:opacity-100 group-hover:scale-100'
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

      {/* Oversized interactive overhead dish carousel */}
      <div
        className="relative mt-2 sm:mt-3 w-full h-[270px] sm:h-[330px] lg:h-[365px] xl:h-[390px] flex items-center justify-center select-none overflow-x-clip"
        onWheel={handleWheel}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            stepDish(1);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            stepDish(-1);
          }
        }}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={`${HERO_CATEGORIES.find((c) => c.id === activeCategory)?.label ?? 'Featured'} dishes carousel. Use left and right arrow keys to switch dishes.`}
      >
        {/* Left peeking neighbor dish — partially cropped at viewport edge */}
        {prevDish && (
          <motion.button
            key={`prev-${prevDish.id}-${activeDishId}`}
            type="button"
            onClick={() => jumpToDish(prevDish, -1)}
            aria-label={`View ${prevDish.name}`}
            initial={reduced ? { opacity: 0 } : { opacity: 0.45, scale: 0.72, x: -24 }}
            animate={{ opacity: 0.88, scale: 1, x: 0 }}
            transition={reduced ? { duration: 0.2 } : { type: 'spring', stiffness: 220, damping: 28 }}
            className="hidden sm:flex absolute left-[-130px] md:left-[-120px] lg:left-[-110px] xl:left-[-70px] top-1/2 -translate-y-1/2 w-[250px] h-[250px] md:w-[270px] md:h-[270px] lg:w-[300px] lg:h-[300px] xl:w-[320px] xl:h-[320px] items-center justify-center rounded-full focus-visible:outline-offset-4"
          >
            <img
              src={prevDish.image}
              alt=""
              width={320}
              height={320}
              draggable={false}
              className="w-full h-full object-contain dish-float-shadow -rotate-12 opacity-90 hover:opacity-100 transition-opacity duration-200"
            />
          </motion.button>
        )}

        {/* Mobile cropped left peek */}
        {prevDish && (
          <button
            type="button"
            onClick={() => jumpToDish(prevDish, -1)}
            aria-label={`View ${prevDish.name}`}
            className="sm:hidden absolute left-[-108px] top-1/2 -translate-y-1/2 w-[166px] h-[166px] flex items-center justify-center rounded-full opacity-85"
          >
            <img
              src={prevDish.image}
              alt=""
              width={166}
              height={166}
              draggable={false}
              className="w-full h-full object-contain dish-float-shadow -rotate-12"
            />
          </button>
        )}

        {/* Right peeking neighbor dish — partially cropped at viewport edge */}
        {nextDish && (
          <motion.button
            key={`next-${nextDish.id}-${activeDishId}`}
            type="button"
            onClick={() => jumpToDish(nextDish, 1)}
            aria-label={`View ${nextDish.name}`}
            initial={reduced ? { opacity: 0 } : { opacity: 0.45, scale: 0.72, x: 24 }}
            animate={{ opacity: 0.88, scale: 1, x: 0 }}
            transition={reduced ? { duration: 0.2 } : { type: 'spring', stiffness: 220, damping: 28 }}
            className="hidden sm:flex absolute right-[-130px] md:right-[-120px] lg:right-[-110px] xl:right-[-70px] top-1/2 -translate-y-1/2 w-[250px] h-[250px] md:w-[270px] md:h-[270px] lg:w-[300px] lg:h-[300px] xl:w-[320px] xl:h-[320px] items-center justify-center rounded-full focus-visible:outline-offset-4"
          >
            <img
              src={nextDish.image}
              alt=""
              width={320}
              height={320}
              draggable={false}
              className="w-full h-full object-contain dish-float-shadow rotate-12 opacity-90 hover:opacity-100 transition-opacity duration-200"
            />
          </motion.button>
        )}

        {/* Mobile cropped right peek */}
        {nextDish && (
          <button
            type="button"
            onClick={() => jumpToDish(nextDish, 1)}
            aria-label={`View ${nextDish.name}`}
            className="sm:hidden absolute right-[-108px] top-1/2 -translate-y-1/2 w-[166px] h-[166px] flex items-center justify-center rounded-full opacity-85"
          >
            <img
              src={nextDish.image}
              alt=""
              width={166}
              height={166}
              draggable={false}
              className="w-full h-full object-contain dish-float-shadow rotate-12"
            />
          </button>
        )}

        {/* Centerpiece draggable dish */}
        <motion.div
          style={{
            x: smoothX,
            rotate: reduced ? 0 : dragRotate,
            scale: reduced ? 1 : dragScale,
            touchAction: 'pan-y',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative z-10 w-[262px] h-[262px] sm:w-[325px] sm:h-[325px] lg:w-[365px] lg:h-[365px] xl:w-[390px] xl:h-[390px] flex items-center justify-center ${isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentDish.id}
              initial={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * 90, rotate: direction * 11, scale: 0.88 }
              }
              animate={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
              exit={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: -direction * 90, rotate: -direction * 11, scale: 0.88 }
              }
              transition={
                reduced
                  ? { duration: 0.18 }
                  : { type: 'spring', stiffness: 250, damping: 26, mass: 0.9 }
              }
              className="w-full h-full flex items-center justify-center"
            >
              {!isCustomizerOpen && (
                <motion.img
                  layoutId={`dish-media-${currentDish.id}`}
                  src={currentDish.image}
                  alt={currentDish.imageAlt}
                  width={445}
                  height={445}
                  fetchPriority="high"
                  draggable={false}
                  transition={
                    reduced
                      ? { duration: 0.18 }
                      : { type: 'spring', stiffness: 260, damping: 28, mass: 0.9 }
                  }
                  className="w-full h-full object-contain dish-float-shadow pointer-events-none"
                />
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Minimal arrow buttons sitting cleanly in open whitespace between center and peeking dishes */}
        {categoryDishes.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => stepDish(-1)}
              aria-label="Previous dish"
              className="hidden sm:flex absolute left-[24%] md:left-[26%] lg:left-[calc(50%-252px)] top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full items-center justify-center transition-colors duration-150 hover:bg-[#FFFDF9]"
              style={{
                backgroundColor: 'rgba(255, 253, 249, 0.86)',
                color: 'var(--ink)',
                boxShadow: '0 8px 20px rgba(34,32,30,0.09)',
              }}
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={1.8} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => stepDish(1)}
              aria-label="Next dish"
              className="hidden sm:flex absolute right-[24%] md:right-[26%] lg:right-[calc(50%-252px)] top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full items-center justify-center transition-colors duration-150 hover:bg-[#FFFDF9]"
              style={{
                backgroundColor: 'rgba(255, 253, 249, 0.86)',
                color: 'var(--ink)',
                boxShadow: '0 8px 20px rgba(34,32,30,0.09)',
              }}
            >
              <ChevronRight className="w-5 h-5" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* Dish pagination dots */}
      {categoryDishes.length > 1 && (
        <div className="mt-1 flex items-center justify-center gap-2" aria-label="Dish selector dots">
          {categoryDishes.map((dish, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={dish.id}
                type="button"
                onClick={() => {
                  setDirection(idx > activeIndex ? 1 : -1);
                  onSelectDishId(dish.id);
                }}
                aria-label={`Select ${dish.name}`}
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
      )}

      {/* Centered dish metadata */}
      <div className="mx-auto max-w-[440px] px-4 mt-2.5 text-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`info-${currentDish.id}`}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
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
