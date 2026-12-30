import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { Dish } from '../types/restaurant';

interface PackingOverlayProps {
  dish: Dish;
  targetRect: DOMRect | null;
  onComplete: () => void;
}

const CONFETTI_PIECES = [
  { x: -115, y: -90, r: -48, c: '#E9461A', w: 9, h: 5 },
  { x: -82, y: -128, r: 22, c: '#D4A024', w: 7, h: 7 },
  { x: -45, y: -145, r: -18, c: '#256343', w: 10, h: 4 },
  { x: 0, y: -152, r: 40, c: '#E9461A', w: 8, h: 5 },
  { x: 52, y: -140, r: -35, c: '#FFFDF9', w: 9, h: 6 },
  { x: 90, y: -118, r: 28, c: '#D4A024', w: 8, h: 5 },
  { x: 122, y: -82, r: -52, c: '#256343', w: 7, h: 7 },
  { x: -128, y: -38, r: 16, c: '#D4A024', w: 8, h: 4 },
  { x: 126, y: -32, r: -24, c: '#E9461A', w: 8, h: 5 },
  { x: -64, y: -102, r: 62, c: '#C89F74', w: 7, h: 4 },
  { x: 74, y: -96, r: -60, c: '#C89F74', w: 7, h: 4 },
  { x: -24, y: -122, r: 32, c: '#B5301C', w: 6, h: 6 },
];

/** Subtle woven kente ribbon strip used ONLY on the kraft takeaway box */
function KenteRibbon({ x = 0, y = 0, width = 200, height = 10 }: { x?: number; y?: number; width?: number; height?: number }) {
  const tile = 20;
  const count = Math.ceil(width / tile);
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="0" y="0" width={width} height={height} fill="#22201E" />
      {Array.from({ length: count }).map((_, i) => (
        <g key={i} transform={`translate(${i * tile}, 0)`}>
          <rect x="0" y="0" width="6" height={height} fill="#D4A024" />
          <rect x="6" y="0" width="4" height={height / 2} fill="#B5301C" />
          <rect x="6" y={height / 2} width="4" height={height / 2} fill="#256343" />
          <rect x="10" y="0" width="4" height={height} fill="#22201E" />
          <rect x="14" y="0" width="6" height={height / 2} fill="#256343" />
          <rect x="14" y={height / 2} width="6" height={height / 2} fill="#D4A024" />
          <rect x="2" y={height * 0.35} width="2" height={height * 0.3} fill="#22201E" />
        </g>
      ))}
    </g>
  );
}

export function PackingOverlay({ dish, targetRect, onComplete }: PackingOverlayProps) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<'drop' | 'close' | 'fly'>('drop');

  // Compute flight delta from viewport center to bag icon
  const flight = useMemo(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 400;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const tx = targetRect ? targetRect.left + targetRect.width / 2 : vw - 38;
    const ty = targetRect ? targetRect.top + targetRect.height / 2 : 38;
    return {
      dx: tx - vw / 2,
      dy: ty - vh / 2,
    };
  }, [targetRect]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKey);

    if (reduced) {
      const done = window.setTimeout(onComplete, 550);
      return () => {
        window.clearTimeout(done);
        window.removeEventListener('keydown', onKey);
      };
    }

    const t1 = window.setTimeout(() => setPhase('close'), 480);
    const t2 = window.setTimeout(() => setPhase('fly'), 1180);
    const t3 = window.setTimeout(onComplete, 1850);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('keydown', onKey);
    };
  }, [onComplete, reduced]);

  if (reduced) {
    return (
      <div
        role="status"
        aria-live="polite"
        onClick={onComplete}
        className="fixed inset-0 z-[70] flex flex-col items-center justify-center px-6 cursor-pointer"
        style={{ backgroundColor: 'rgba(243, 240, 236, 0.94)' }}
      >
        <p className="text-[22px] font-semibold tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
          Packed with love
        </p>
        <p className="mt-1 text-[14px]" style={{ color: 'var(--muted)' }}>
          {dish.name} added to your bag
        </p>
      </div>
    );
  }

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label={`Packing ${dish.name} into your bag`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden"
      style={{ backgroundColor: 'rgba(243, 240, 236, 0.93)', backdropFilter: 'blur(10px)' }}
    >
      {/* Skip button */}
      <button
        type="button"
        onClick={onComplete}
        className="absolute top-5 right-5 z-20 px-4 py-2 rounded-full text-[13px] font-semibold transition-colors hover:brightness-95"
        style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--ink)' }}
      >
        Skip
      </button>

      {/* Main animated stage */}
      <motion.div
        animate={
          phase === 'fly'
            ? { x: flight.dx, y: flight.dy, scale: 0.14, rotate: 12, opacity: 0.25 }
            : { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }
        }
        transition={
          phase === 'fly'
            ? { duration: 0.62, ease: [0.32, 0.04, 0.65, 1] }
            : { type: 'spring', stiffness: 280, damping: 24 }
        }
        className="relative w-[240px] h-[220px] flex items-center justify-center"
      >
        {/* Confetti burst when lid closes */}
        {phase === 'close' && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {CONFETTI_PIECES.map((p, i) => (
              <motion.span
                key={i}
                initial={{ x: 0, y: -12, scale: 0, opacity: 1, rotate: 0 }}
                animate={{
                  x: p.x,
                  y: p.y,
                  scale: [0, 1.15, 0.9],
                  opacity: [1, 1, 0],
                  rotate: p.r * 2.5,
                }}
                transition={{ duration: 0.72, ease: [0.16, 0.84, 0.44, 1], delay: i * 0.015 }}
                className="absolute rounded-[2px]"
                style={{
                  width: `${p.w}px`,
                  height: `${p.h}px`,
                  backgroundColor: p.c,
                }}
              />
            ))}
          </div>
        )}

        {/* Back lip of open kraft box */}
        <svg
          width="220"
          height="170"
          viewBox="0 0 220 170"
          className="absolute bottom-[10px] left-1/2 -translate-x-1/2 overflow-visible"
          aria-hidden="true"
        >
          {/* Open interior shadow */}
          <path d="M26 70 L194 70 L180 120 L40 120 Z" fill="#8C623D" />
          <path d="M26 70 L46 42 L174 42 L194 70 Z" fill="#D2AD85" />
          {/* Side fold wings */}
          <path d="M26 70 L8 52 L34 44 L46 42 Z" fill="#B99065" />
          <path d="M194 70 L212 52 L186 44 L174 42 Z" fill="#B99065" />
        </svg>

        {/* Dish dropping cleanly inside the kraft takeaway box */}
        <motion.img
          src={dish.image}
          alt=""
          width={150}
          height={150}
          initial={{ y: -95, scale: 1.08, opacity: 1 }}
          animate={
            phase === 'drop'
              ? { y: 4, scale: 0.78, opacity: 1 }
              : { y: 22, scale: 0.62, opacity: 0 }
          }
          transition={{ type: 'spring', stiffness: 250, damping: 22 }}
          className="absolute top-[22px] w-[144px] h-[144px] object-contain dish-thumb-shadow z-10"
        />

        {/* Front kraft box body + subtle kente woven ribbon strip */}
        <svg
          width="220"
          height="170"
          viewBox="0 0 220 170"
          className="absolute bottom-[10px] left-1/2 -translate-x-1/2 z-20 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="kraftFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#CFA77C" />
              <stop offset="100%" stopColor="#B88D61" />
            </linearGradient>
          </defs>
          {/* Main front wall */}
          <path
            d="M26 70 L194 70 L182 152 Q181 158 175 158 L45 158 Q39 158 38 152 Z"
            fill="url(#kraftFront)"
          />
          {/* Subtle kente geometric ribbon across box front */}
          <g clipPath="url(#boxClip)">
            <KenteRibbon x={28} y={108} width={164} height={11} />
          </g>
          <clipPath id="boxClip">
            <path d="M26 70 L194 70 L182 152 Q181 158 175 158 L45 158 Q39 158 38 152 Z" />
          </clipPath>
          {/* Tiny warm label mark */}
          <rect x="82" y="130" width="56" height="14" rx="7" fill="#FFFDF9" fillOpacity="0.88" />
          <text
            x="110"
            y="140"
            textAnchor="middle"
            fontSize="7.5"
            fontWeight="700"
            fill="#22201E"
            fontFamily="Manrope, sans-serif"
          >
            AKWAABA
          </text>
          {/* Subtle front crease highlight */}
          <line x1="26" y1="70" x2="194" y2="70" stroke="#E4C6A3" strokeWidth="1.5" />
        </svg>

        {/* Closing top lid flap */}
        <motion.svg
          width="220"
          height="170"
          viewBox="0 0 220 170"
          className="absolute bottom-[10px] left-1/2 -translate-x-1/2 z-30 overflow-visible"
          aria-hidden="true"
          style={{ transformOrigin: '50% 42px' }}
          initial={{ scaleY: -0.95, opacity: 0.9 }}
          animate={
            phase === 'drop'
              ? { scaleY: -0.92, opacity: 0.92 }
              : { scaleY: 1, opacity: 1 }
          }
          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        >
          <path d="M46 42 L174 42 L196 72 L24 72 Z" fill="#D9B68E" />
          <path d="M24 72 L196 72 L193 82 L27 82 Z" fill="#BE9367" />
          <KenteRibbon x={86} y={56} width={48} height={7} />
        </motion.svg>
      </motion.div>

      {/* Caption */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={phase === 'fly' ? { opacity: 0, y: -8 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mt-4 text-center px-6"
      >
        <p className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.025em]" style={{ color: 'var(--ink)' }}>
          Packed with love
        </p>
        <p className="mt-1 text-[13.5px] font-medium" style={{ color: 'var(--muted)' }}>
          {dish.name}
        </p>
      </motion.div>
    </motion.div>
  );
}
