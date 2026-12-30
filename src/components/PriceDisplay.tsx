import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { RESTAURANT_CONFIG } from '../config/restaurantConfig';
import { formatAmount } from '../lib/format';

interface PriceProps {
  amount: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  inverted?: boolean;
  className?: string;
}

export function PriceTag({ amount, size = 'md', inverted = false, className = '' }: PriceProps) {
  const numClass =
    size === 'xl'
      ? 'text-[40px] sm:text-[46px] font-bold tracking-[-0.03em] leading-none'
      : size === 'lg'
        ? 'text-[26px] font-bold tracking-[-0.025em] leading-none'
        : size === 'md'
          ? 'text-[19px] font-bold tracking-[-0.02em] leading-none'
          : 'text-[15px] font-bold tracking-[-0.015em] leading-none';

  const prefixClass =
    size === 'xl'
      ? 'text-[19px] sm:text-[21px] font-bold mr-1'
      : size === 'lg'
        ? 'text-[14px] font-bold mr-0.5'
        : size === 'md'
          ? 'text-[12px] font-bold mr-0.5'
          : 'text-[11px] font-bold mr-0.5';

  return (
    <span className={`inline-flex items-baseline tabular-price ${className}`}>
      <span
        className={prefixClass}
        style={{ color: inverted ? 'rgba(255,253,249,0.88)' : 'var(--accent-text)' }}
      >
        {RESTAURANT_CONFIG.currency.symbol}
      </span>
      <span
        className={numClass}
        style={{ color: inverted ? '#FFFDF9' : 'var(--ink)' }}
      >
        {formatAmount(amount)}
      </span>
    </span>
  );
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

function RollingDigit({ char, direction }: { char: string; direction: number }) {
  const reduced = useReducedMotion();
  const isDigit = DIGITS.includes(char);

  if (!isDigit) {
    return <span className="inline-block">{char}</span>;
  }

  if (reduced) {
    return <span className="inline-block tabular-price">{char}</span>;
  }

  return (
    <span className="relative inline-block overflow-hidden h-[1.08em] leading-[1.08em] align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={char}
          initial={{ y: direction >= 0 ? '85%' : '-85%', opacity: 0.25 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: direction >= 0 ? '-85%' : '85%', opacity: 0.15 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.7 }}
          className="inline-block tabular-price"
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function RollingPrice({
  amount,
  previousAmount,
  className = '',
}: {
  amount: number;
  previousAmount: number;
  className?: string;
}) {
  const formatted = formatAmount(amount);
  const direction = amount >= previousAmount ? 1 : -1;

  return (
    <div
      className={`inline-flex items-baseline justify-center tabular-price ${className}`}
      aria-live="polite"
      aria-atomic="true"
    >
      <span
        className="text-[20px] sm:text-[22px] font-bold mr-1.5"
        style={{ color: 'var(--accent-text)' }}
      >
        {RESTAURANT_CONFIG.currency.symbol}
      </span>
      <span
        className="inline-flex text-[42px] sm:text-[48px] font-bold tracking-[-0.035em] leading-[1.08]"
        style={{ color: 'var(--ink)' }}
      >
        {formatted.split('').map((ch, idx) => (
          <RollingDigit key={`${idx}-${formatted.length}`} char={ch} direction={direction} />
        ))}
      </span>
    </div>
  );
}
