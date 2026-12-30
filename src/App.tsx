import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { BagDrawer } from './components/BagDrawer';
import { ChatWidget } from './components/ChatWidget';
import { DishCustomizer } from './components/DishCustomizer';
import { Header } from './components/Header';
import { HeroCarousel } from './components/HeroCarousel';
import { MenuSection } from './components/MenuSection';
import { PackingOverlay } from './components/PackingOverlay';
import { StoryVisitFooter } from './components/StoryVisitFooter';
import { RESTAURANT_CONFIG, getDishSizes } from './config/restaurantConfig';
import { computeUnitPrice, makeBagKey } from './lib/format';
import type { BagItem, Dish, ExtraId, HeroCategoryId, SizeId } from './types/restaurant';

const STORAGE_KEY = 'akwaaba-kitchen-bag-v1';

function loadInitialBag(): BagItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface PendingPack {
  item: BagItem;
  dish: Dish;
  targetRect: DOMRect | null;
}

export function App() {
  const reduced = useReducedMotion();
  const [bag, setBag] = useState<BagItem[]>(() => loadInitialBag());
  const [activeCategory, setActiveCategory] = useState<HeroCategoryId>('rice');
  const [activeDishId, setActiveDishId] = useState<string>(RESTAURANT_CONFIG.dishes[0].id);
  const [customizingDish, setCustomizingDish] = useState<Dish | null>(null);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [pendingPack, setPendingPack] = useState<PendingPack | null>(null);
  const [bagPulseKey, setBagPulseKey] = useState(0);
  const [toastText, setToastText] = useState<string | null>(null);

  const headerBagRef = useRef<HTMLButtonElement | null>(null);
  const customizerBagRef = useRef<HTMLButtonElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, [bag]);

  const bagCount = useMemo(() => bag.reduce((sum, item) => sum + item.quantity, 0), [bag]);

  const showToast = useCallback((message: string) => {
    setToastText(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastText(null), 2400);
  }, []);

  const addItemToBag = useCallback((newItem: BagItem) => {
    setBag((curr) => {
      const existing = curr.find((item) => item.key === newItem.key);
      if (existing) {
        return curr.map((item) =>
          item.key === newItem.key ? { ...item, quantity: item.quantity + newItem.quantity } : item
        );
      }
      return [...curr, newItem];
    });
    setBagPulseKey((k) => k + 1);
  }, []);

  const handleSelectCategory = useCallback((category: HeroCategoryId) => {
    setActiveCategory(category);
    const firstDish = RESTAURANT_CONFIG.dishes.find(
      (d) => d.category === category && d.featuredInHero !== false
    );
    if (firstDish) {
      setActiveDishId(firstDish.id);
    }
  }, []);

  const handleSelectDishId = useCallback((dishId: string) => {
    setActiveDishId(dishId);
    const dish = RESTAURANT_CONFIG.dishes.find((d) => d.id === dishId);
    if (dish && dish.category !== 'drinks') {
      setActiveCategory(dish.category as HeroCategoryId);
    }
  }, []);

  const handleCommitCustomAdd = useCallback(
    ({
      dish,
      sizeId,
      sizeLabel,
      extras,
      unitPrice,
    }: {
      dish: Dish;
      sizeId: SizeId;
      sizeLabel: string;
      extras: ExtraId[];
      unitPrice: number;
      dishRect: DOMRect | null;
    }) => {
      const targetRect =
        headerBagRef.current?.getBoundingClientRect() ??
        customizerBagRef.current?.getBoundingClientRect() ??
        null;

      const item: BagItem = {
        key: makeBagKey(dish.id, sizeId, extras),
        dishId: dish.id,
        name: dish.name,
        image: dish.image,
        sizeId,
        sizeLabel,
        extras: [...extras].sort(),
        unitPrice,
        quantity: 1,
      };

      setPendingPack({ item, dish, targetRect });
    },
    []
  );

  const handlePackComplete = useCallback(() => {
    if (!pendingPack) return;
    addItemToBag(pendingPack.item);
    const name = pendingPack.item.name;
    setPendingPack(null);
    setCustomizingDish(null);
    showToast(`${name} added to bag`);
  }, [pendingPack, addItemToBag, showToast]);

  const handleQuickAdd = useCallback(
    (dish: Dish) => {
      const firstSize = getDishSizes(dish.id)[0];
      const item: BagItem = {
        key: makeBagKey(dish.id, firstSize.id, []),
        dishId: dish.id,
        name: dish.name,
        image: dish.image,
        sizeId: firstSize.id,
        sizeLabel: firstSize.label,
        extras: [],
        unitPrice: computeUnitPrice(dish, firstSize.id, []),
        quantity: 1,
      };
      addItemToBag(item);
      showToast(`${dish.name} added to bag`);
    },
    [addItemToBag, showToast]
  );

  const handleUpdateQty = useCallback((key: string, delta: number) => {
    setBag((curr) =>
      curr
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setBag((curr) => curr.filter((item) => item.key !== key));
  }, []);

  const handleClearBag = useCallback(() => {
    setBag([]);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-svh flex flex-col" style={{ backgroundColor: 'var(--bg)' }}>
        <a href="#main-content" className="skip-link">
          Skip to menu
        </a>

        <Header
          bagCount={bagCount}
          bagPulseKey={bagPulseKey}
          onOpenBag={() => setIsBagOpen(true)}
          bagButtonRef={headerBagRef}
        />

        <main id="main-content" className="flex-1">
          <HeroCarousel
            activeCategory={activeCategory}
            activeDishId={activeDishId}
            onSelectCategory={handleSelectCategory}
            onSelectDishId={handleSelectDishId}
            onCustomize={(dish) => setCustomizingDish(dish)}
            isCustomizerOpen={Boolean(customizingDish)}
          />

          <MenuSection
            onCustomize={(dish) => setCustomizingDish(dish)}
            onQuickAdd={handleQuickAdd}
          />

          <StoryVisitFooter />
        </main>

        {/* Full-screen shared-element dish customizer */}
        <AnimatePresence>
          {customizingDish && (
            <DishCustomizer
              dish={customizingDish}
              bagCount={bagCount}
              bagButtonRef={customizerBagRef}
              onOpenBag={() => setIsBagOpen(true)}
              onClose={() => setCustomizingDish(null)}
              onCommitAdd={handleCommitCustomAdd}
            />
          )}
        </AnimatePresence>

        {/* ~2 second skippable kraft takeaway box packing animation */}
        <AnimatePresence>
          {pendingPack && (
            <PackingOverlay
              dish={pendingPack.dish}
              targetRect={pendingPack.targetRect}
              onComplete={handlePackComplete}
            />
          )}
        </AnimatePresence>

        {/* Rounded Bag & WhatsApp Demo Checkout sheet/panel */}
        <BagDrawer
          isOpen={isBagOpen}
          items={bag}
          onClose={() => setIsBagOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearBag={handleClearBag}
        />

        {/* Floating AI Chatbot — hidden whenever customization, packing, or bag sheet is open */}
        <ChatWidget
          hidden={Boolean(customizingDish || pendingPack || isBagOpen)}
          onAddDishToBag={handleQuickAdd}
          onCustomizeDish={(dish) => setCustomizingDish(dish)}
        />

        {/* Minimal confirmation toast */}
        <AnimatePresence>
          {toastText && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.2 }}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] px-5 py-2.5 rounded-full text-[13.5px] font-semibold text-[#FFFDF9] shadow-lg whitespace-nowrap pointer-events-none"
              style={{ backgroundColor: 'var(--ink)' }}
            >
              {toastText}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default App;
