import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { RESTAURANT_CONFIG, getExtraById } from '../config/restaurantConfig';
import {
  buildWhatsAppOrderSummary,
  formatPrice,
  getDeliveryFee,
  getWhatsAppUrl,
} from '../lib/format';
import type { BagItem, CheckoutFormState, PaymentMethod } from '../types/restaurant';
import { PriceTag } from './PriceDisplay';

interface BagDrawerProps {
  isOpen: boolean;
  items: BagItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearBag: () => void;
}

const DEFAULT_FORM: CheckoutFormState = {
  fulfillment: 'delivery',
  customerName: '',
  phone: '',
  area: 'Osu',
  landmark: '',
  paymentMethod: 'mtn_momo',
  note: '',
};

export function BagDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearBag,
}: BagDrawerProps) {
  const reduced = useReducedMotion();
  const [form, setForm] = useState<CheckoutFormState>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summaryText, setSummaryText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const isPickup = form.fulfillment === 'pickup';
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items]
  );
  const deliveryFee = items.length === 0 || isPickup ? 0 : getDeliveryFee(form.area);
  const total = subtotal + deliveryFee;

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const validateAndPrepare = () => {
    const nextErrors: Record<string, string> = {};
    if (!form.customerName.trim()) {
      nextErrors.customerName = 'Enter your name so we can label the order.';
    }
    const digits = form.phone.replace(/[^\d]/g, '');
    if (digits.length < 9) {
      nextErrors.phone = 'Enter a valid Ghana phone number, e.g. 024 000 0000.';
    }
    if (!isPickup && !form.landmark.trim()) {
      nextErrors.landmark = 'Add a street, house number, or nearby Accra landmark.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSummaryText(null);
      return;
    }

    const text = buildWhatsAppOrderSummary(items, form);
    setSummaryText(text);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!summaryText) return;
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const waUrl = summaryText ? getWhatsAppUrl(summaryText) : null;
  const hasConfiguredWa = Boolean(RESTAURANT_CONFIG.contact.whatsappNumber.replace(/[^\d]/g, ''));

  const paymentOptions: Array<{ id: PaymentMethod; label: string; hint: string }> = [
    { id: 'mtn_momo', label: 'MTN MoMo', hint: 'Mobile Money' },
    { id: 'telecel_cash', label: 'Telecel Cash', hint: 'Mobile Money' },
    {
      id: 'cash',
      label: isPickup ? 'Cash on pickup' : 'Cash on delivery',
      hint: 'Pay in person',
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end md:items-stretch md:justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Your bag and checkout"
        >
          {/* Scrim */}
          <motion.button
            type="button"
            aria-label="Close bag"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 w-full h-full border-0 cursor-default"
            style={{ backgroundColor: 'rgba(34, 32, 30, 0.36)', backdropFilter: 'blur(4px)' }}
          />

          {/* Rounded mobile bottom sheet / desktop floating side panel */}
          <motion.div
            initial={reduced ? { opacity: 0 } : { y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { y: 40, opacity: 0 }}
            transition={reduced ? { duration: 0.16 } : { type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 w-full md:w-[460px] md:m-4 max-h-[90svh] md:max-h-[calc(100svh-2rem)] rounded-t-[28px] md:rounded-[28px] flex flex-col overflow-hidden"
            style={{ backgroundColor: 'var(--surface)', boxShadow: 'var(--shadow-panel)' }}
          >
            {/* Mobile grab indicator */}
            <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0" aria-hidden="true">
              <div className="w-10 h-1 rounded-full bg-black/15" />
            </div>

            {/* Header */}
            <div
              className="px-6 pt-4 md:pt-6 pb-4 flex items-center justify-between gap-3 shrink-0"
              style={{ borderBottom: '1px solid var(--border-subtle)' }}
            >
              <div>
                <h2
                  className="text-[20px] font-semibold tracking-[-0.02em]"
                  style={{ color: 'var(--ink)' }}
                >
                  Your bag
                </h2>
                <p className="text-[12.5px] font-medium" style={{ color: 'var(--muted)' }}>
                  Demo checkout — no real order or payment is sent
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close bag panel"
                className="w-10 h-10 rounded-full flex items-center justify-center transition-colors hover:bg-black/5"
                style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--ink)' }}
              >
                <X className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto sheet-scroll px-6 py-5 space-y-6">
              {items.length === 0 ? (
                <div className="py-12 flex flex-col items-center text-center">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
                    style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--muted)' }}
                  >
                    <ShoppingBag className="w-7 h-7" strokeWidth={1.5} aria-hidden="true" />
                  </div>
                  <p className="text-[17px] font-semibold" style={{ color: 'var(--ink)' }}>
                    Your bag is empty
                  </p>
                  <p
                    className="mt-1.5 text-[14px] max-w-[30ch]"
                    style={{ color: 'var(--muted)' }}
                  >
                    Pick a dish from the hero carousel or explore the menu to start building an order.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 px-6 h-11 rounded-full text-[14px] font-semibold text-[#FFFDF9] cta-glow"
                  >
                    Browse dishes
                  </button>
                </div>
              ) : (
                <>
                  {/* Bag items */}
                  <ul className="space-y-4">
                    {items.map((item) => {
                      const extraLabels = item.extras.map((id) => getExtraById(id)?.label ?? id);
                      return (
                        <li
                          key={item.key}
                          className="flex items-start gap-3.5 pb-4"
                          style={{ borderBottom: '1px solid var(--border-subtle)' }}
                        >
                          <img
                            src={item.image}
                            alt=""
                            width={62}
                            height={62}
                            className="w-[62px] h-[62px] object-contain shrink-0 dish-thumb-shadow"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className="text-[15px] font-semibold leading-tight"
                                style={{ color: 'var(--ink)' }}
                              >
                                {item.name}
                              </p>
                              <button
                                type="button"
                                onClick={() => onRemoveItem(item.key)}
                                aria-label={`Remove ${item.name}`}
                                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 hover:bg-black/5"
                                style={{ color: 'var(--muted)' }}
                              >
                                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
                              </button>
                            </div>
                            <p
                              className="text-[12.5px] mt-0.5 leading-snug"
                              style={{ color: 'var(--muted)' }}
                            >
                              {item.sizeLabel}
                              {extraLabels.length > 0 ? `, + ${extraLabels.join(', ')}` : ''}
                            </p>

                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <div
                                className="inline-flex items-center rounded-full p-0.5 gap-1"
                                style={{ backgroundColor: 'var(--surface-soft)' }}
                              >
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.key, -1)}
                                  aria-label={`Decrease quantity of ${item.name}`}
                                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#FFFDF9] transition-colors"
                                  style={{ color: 'var(--ink)' }}
                                >
                                  <Minus className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
                                </button>
                                <span
                                  className="min-w-[24px] text-center text-[13.5px] font-semibold tabular-price"
                                  style={{ color: 'var(--ink)' }}
                                >
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.key, 1)}
                                  aria-label={`Increase quantity of ${item.name}`}
                                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#FFFDF9] transition-colors"
                                  style={{ color: 'var(--ink)' }}
                                >
                                  <Plus className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
                                </button>
                              </div>
                              <PriceTag amount={item.unitPrice * item.quantity} size="sm" />
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onClearBag();
                        setSummaryText(null);
                      }}
                      className="text-[12.5px] font-medium underline underline-offset-4 hover:opacity-80"
                      style={{ color: 'var(--muted)' }}
                    >
                      Clear bag
                    </button>
                  </div>

                  {/* Delivery vs Pickup segmented toggle */}
                  <div
                    className="p-1 rounded-full grid grid-cols-2"
                    style={{ backgroundColor: 'var(--surface-soft)' }}
                    role="radiogroup"
                    aria-label="Fulfillment option"
                  >
                    {(['delivery', 'pickup'] as const).map((mode) => {
                      const active = form.fulfillment === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setForm((f) => ({ ...f, fulfillment: mode }));
                            setSummaryText(null);
                          }}
                          className="relative h-10 rounded-full text-[13.5px] font-semibold transition-colors"
                          style={{ color: active ? '#FFFDF9' : 'var(--ink)' }}
                        >
                          {active && (
                            <motion.span
                              layoutId="fulfillment-pill"
                              transition={
                                reduced ? { duration: 0.14 } : { type: 'spring', stiffness: 450, damping: 32 }
                              }
                              className="absolute inset-0 rounded-full"
                              style={{ backgroundColor: 'var(--ink)' }}
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-10">
                            {mode === 'delivery' ? 'Delivery' : 'Pickup (Osu)'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Checkout form */}
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="checkout-name"
                        className="block text-[13px] font-semibold mb-1.5"
                        style={{ color: 'var(--ink)' }}
                      >
                        Your name
                      </label>
                      <input
                        id="checkout-name"
                        name="customerName"
                        type="text"
                        autoComplete="name"
                        value={form.customerName}
                        onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                        placeholder="Ama Mensah…"
                        className="w-full h-11 px-4 rounded-2xl text-[14.5px] bg-[#F3F0EC]"
                        style={{
                          color: 'var(--ink)',
                          border: errors.customerName
                            ? '1.5px solid var(--accent-fill)'
                            : '1px solid transparent',
                        }}
                      />
                      {errors.customerName && (
                        <p className="mt-1 text-[12px] font-medium" style={{ color: 'var(--accent-text)' }}>
                          {errors.customerName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-phone"
                        className="block text-[13px] font-semibold mb-1.5"
                        style={{ color: 'var(--ink)' }}
                      >
                        Phone number
                      </label>
                      <input
                        id="checkout-phone"
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={form.phone}
                        onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                        placeholder="024 123 4567…"
                        className="w-full h-11 px-4 rounded-2xl text-[14.5px] bg-[#F3F0EC]"
                        style={{
                          color: 'var(--ink)',
                          border: errors.phone
                            ? '1.5px solid var(--accent-fill)'
                            : '1px solid transparent',
                        }}
                      />
                      {errors.phone && (
                        <p className="mt-1 text-[12px] font-medium" style={{ color: 'var(--accent-text)' }}>
                          {errors.phone}
                        </p>
                      )}
                    </div>

                    {!isPickup && (
                      <>
                        <div>
                          <label
                            htmlFor="checkout-area"
                            className="block text-[13px] font-semibold mb-1.5"
                            style={{ color: 'var(--ink)' }}
                          >
                            Accra neighborhood
                          </label>
                          <select
                            id="checkout-area"
                            name="area"
                            value={form.area}
                            onChange={(e) => {
                              setForm((f) => ({ ...f, area: e.target.value }));
                              setSummaryText(null);
                            }}
                            className="w-full h-11 px-4 rounded-2xl text-[14.5px] bg-[#F3F0EC]"
                            style={{ color: 'var(--ink)', backgroundColor: '#F3F0EC' }}
                          >
                            {RESTAURANT_CONFIG.deliveryAreas.map((a) => (
                              <option key={a.name} value={a.name}>
                                {a.name} ({formatPrice(a.fee)}, {a.etaMinutes})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="checkout-landmark"
                            className="block text-[13px] font-semibold mb-1.5"
                            style={{ color: 'var(--ink)' }}
                          >
                            Location or landmark
                          </label>
                          <input
                            id="checkout-landmark"
                            name="landmark"
                            type="text"
                            autoComplete="street-address"
                            value={form.landmark}
                            onChange={(e) => setForm((f) => ({ ...f, landmark: e.target.value }))}
                            placeholder="Near Oxford Street Shell, blue gate…"
                            className="w-full h-11 px-4 rounded-2xl text-[14.5px] bg-[#F3F0EC]"
                            style={{
                              color: 'var(--ink)',
                              border: errors.landmark
                                ? '1.5px solid var(--accent-fill)'
                                : '1px solid transparent',
                            }}
                          />
                          {errors.landmark && (
                            <p className="mt-1 text-[12px] font-medium" style={{ color: 'var(--accent-text)' }}>
                              {errors.landmark}
                            </p>
                          )}
                        </div>
                      </>
                    )}

                    {/* Payment preference (no payment collected) */}
                    <div>
                      <p className="text-[13px] font-semibold mb-2" style={{ color: 'var(--ink)' }}>
                        Payment preference
                      </p>
                      <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Payment preference">
                        {paymentOptions.map((opt) => {
                          const active = form.paymentMethod === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setForm((f) => ({ ...f, paymentMethod: opt.id }))}
                              className="w-full px-4 py-2.5 rounded-2xl flex items-center justify-between text-left transition-colors"
                              style={{
                                backgroundColor: active ? 'var(--ink)' : '#F3F0EC',
                                color: active ? '#FFFDF9' : 'var(--ink)',
                              }}
                            >
                              <span className="text-[13.5px] font-semibold">{opt.label}</span>
                              <span
                                className="text-[12px]"
                                style={{
                                  color: active ? 'rgba(255,253,249,0.72)' : 'var(--muted)',
                                }}
                              >
                                {opt.hint}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-2 text-[12px]" style={{ color: 'var(--muted)' }}>
                        Preference only. This demo never collects payment details or charges you.
                      </p>
                    </div>
                  </div>

                  {/* Prepared WhatsApp Order Summary preview */}
                  {summaryText && (
                    <div
                      className="rounded-2xl p-4 space-y-3"
                      style={{ backgroundColor: '#F3F0EC' }}
                      aria-live="polite"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
                          WhatsApp order summary ready
                        </span>
                        <button
                          type="button"
                          onClick={handleCopy}
                          className="inline-flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1.5 rounded-full bg-[#FFFDF9]"
                          style={{ color: 'var(--ink)' }}
                        >
                          {copied ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>

                      <pre
                        className="whitespace-pre-wrap text-[12px] leading-relaxed font-sans max-h-44 overflow-y-auto"
                        style={{ color: 'var(--ink)' }}
                      >
                        {summaryText}
                      </pre>

                      <p
                        className="text-[12px] font-medium pt-1"
                        style={{ color: 'var(--accent-text)' }}
                      >
                        Demo notice: no real order is sent.
                        {!hasConfiguredWa &&
                          ' Add a restaurant WhatsApp number in src/config/restaurantConfig.ts to enable opening WhatsApp directly.'}
                      </p>

                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 w-full h-11 rounded-full text-[14px] font-semibold text-[#FFFDF9]"
                          style={{ backgroundColor: '#1E7A48' }}
                        >
                          <MessageCircle className="w-4 h-4" aria-hidden="true" />
                          Open WhatsApp
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Sticky totals + CTA footer */}
            {items.length > 0 && (
              <div
                className="px-6 pt-4 pb-5 safe-bottom shrink-0 space-y-3"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <div className="space-y-1 text-[13.5px]">
                  <div className="flex justify-between" style={{ color: 'var(--muted)' }}>
                    <span>Subtotal</span>
                    <span className="tabular-price font-medium">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between" style={{ color: 'var(--muted)' }}>
                    <span>{isPickup ? 'Pickup' : `Delivery (${form.area})`}</span>
                    <span className="tabular-price font-medium">
                      {isPickup ? 'Free' : formatPrice(deliveryFee)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between pt-1.5">
                    <span className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>
                      Total
                    </span>
                    <PriceTag amount={total} size="lg" />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={validateAndPrepare}
                  className="cta-glow w-full h-[56px] rounded-full text-[15.5px] font-semibold text-[#FFFDF9] flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4.5 h-4.5" strokeWidth={2} aria-hidden="true" />
                  Prepare WhatsApp order
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
