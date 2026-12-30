import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Plus, Search, X } from 'lucide-react';
import { RESTAURANT_CONFIG } from '../config/restaurantConfig';
import type { CategoryId, Dish } from '../types/restaurant';
import { PriceTag } from './PriceDisplay';

interface MenuSectionProps {
  onCustomize: (dish: Dish) => void;
  onQuickAdd: (dish: Dish) => void;
}

export function MenuSection({ onCustomize, onQuickAdd }: MenuSectionProps) {
  const reduced = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RESTAURANT_CONFIG.dishes.filter((dish) => {
      if (selectedCategory !== 'all' && dish.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        dish.name.toLowerCase().includes(q) ||
        dish.shortIngredients.toLowerCase().includes(q) ||
        dish.spiceLevel.toLowerCase().includes(q) ||
        dish.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [selectedCategory, query]);

  const filterTabs: Array<{ id: 'all' | CategoryId; label: string }> = [
    { id: 'all', label: 'All' },
    ...RESTAURANT_CONFIG.categories.map((c) => ({ id: c.id, label: c.label })),
  ];

  return (
    <section
      id="menu"
      aria-labelledby="menu-heading"
      className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-10 py-16 sm:py-24 scroll-mt-10"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2
            id="menu-heading"
            className="heading-balance text-[clamp(1.75rem,3.6vw,2.55rem)] leading-[1.1] tracking-[-0.03em] font-semibold"
          >
            <span style={{ color: 'var(--ink)' }}>Full menu,</span>{' '}
            <span className="font-light" style={{ color: 'var(--muted-display)' }}>
              freshly plated.
            </span>
          </h2>
          <p className="mt-2 text-[14.5px] max-w-[46ch]" style={{ color: 'var(--muted)' }}>
            Tap any dish to customize size and extras, or use the plus button to add it directly to your bag.
          </p>
        </div>

        {/* Clean search input */}
        <div className="relative w-full md:w-[290px]">
          <label htmlFor="menu-search" className="sr-only">
            Search menu dishes
          </label>
          <Search
            className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--muted)' }}
            aria-hidden="true"
          />
          <input
            id="menu-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search jollof, tilapia, mild…"
            className="w-full h-11 pl-11 pr-10 rounded-full text-[14px]"
            style={{
              backgroundColor: 'var(--surface)',
              color: 'var(--ink)',
              border: '1px solid var(--border-subtle)',
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="w-7 h-7 rounded-full flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 hover:bg-black/5"
              style={{ color: 'var(--muted)' }}
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Category filter pills */}
      <div
        role="tablist"
        aria-label="Filter full menu by category"
        className="mt-7 flex items-center gap-2 overflow-x-auto no-scrollbar pb-2"
      >
        {filterTabs.map((tab) => {
          const active = tab.id === selectedCategory;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(tab.id)}
              className="relative shrink-0 h-10 px-4.5 rounded-full text-[13.5px] font-semibold transition-colors whitespace-nowrap"
              style={{
                color: active ? '#FFFDF9' : 'var(--ink)',
                backgroundColor: active ? 'transparent' : 'var(--surface-soft)',
              }}
            >
              {active && (
                <motion.span
                  layoutId="menu-filter-pill"
                  transition={
                    reduced ? { duration: 0.14 } : { type: 'spring', stiffness: 460, damping: 32 }
                  }
                  className="absolute inset-0 rounded-full"
                  style={{ backgroundColor: 'var(--ink)' }}
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Open, borderless dish list (no heavy cards/rectangles) */}
      {filtered.length === 0 ? (
        <div className="py-14 text-center">
          <p className="text-[16px] font-semibold" style={{ color: 'var(--ink)' }}>
            No dishes match “{query}”
          </p>
          <p className="mt-1 text-[14px]" style={{ color: 'var(--muted)' }}>
            Try another keyword or clear your filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('all');
            }}
            className="mt-4 px-5 h-10 rounded-full text-[13.5px] font-semibold"
            style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--ink)' }}
          >
            Show all dishes
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-9 gap-y-11">
          {filtered.map((dish) => (
            <article
              key={dish.id}
              className="group flex flex-col justify-between pb-6"
              style={{ borderBottom: '1px solid var(--border-subtle)' }}
            >
              <button
                type="button"
                onClick={() => onCustomize(dish)}
                className="flex flex-col items-start text-left w-full rounded-2xl focus-visible:outline-offset-4"
              >
                <div className="w-full flex items-center justify-center py-2">
                  <img
                    src={dish.image}
                    alt={dish.imageAlt}
                    width={210}
                    height={210}
                    loading="lazy"
                    decoding="async"
                    className="w-[180px] h-[180px] sm:w-[205px] sm:h-[205px] object-contain dish-thumb-shadow transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <h3
                  className="mt-3 text-[17.5px] font-semibold tracking-[-0.015em] leading-snug"
                  style={{ color: 'var(--ink)' }}
                >
                  {dish.name}
                </h3>
                <p
                  className="mt-1 text-[13.5px] leading-relaxed line-clamp-2 copy-pretty"
                  style={{ color: 'var(--muted)' }}
                >
                  {dish.shortIngredients}
                </p>
              </button>

              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <PriceTag amount={dish.basePrice} size="md" />
                  <span
                    className="text-[12px] font-medium truncate"
                    style={{ color: 'var(--muted)' }}
                  >
                    {dish.spiceLevel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onQuickAdd(dish)}
                  aria-label={`Add ${dish.name} to bag`}
                  className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-transform duration-150 hover:scale-105 active:scale-95"
                  style={{
                    backgroundColor: 'var(--accent-fill)',
                    color: '#FFFDF9',
                    boxShadow: '0 8px 18px -6px rgba(233,70,26,0.45)',
                  }}
                >
                  <Plus className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
