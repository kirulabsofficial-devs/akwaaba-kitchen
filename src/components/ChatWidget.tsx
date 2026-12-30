import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MessageCircle, Plus, Send, Sparkles, X } from 'lucide-react';
import { RESTAURANT_CONFIG, getDishById } from '../config/restaurantConfig';
import { QUICK_REPLIES, answerFromDemoConfig } from '../lib/demoChatEngine';
import { formatPrice } from '../lib/format';
import type { ChatMessage, Dish } from '../types/restaurant';

interface ChatWidgetProps {
  hidden: boolean;
  onAddDishToBag: (dish: Dish) => void;
  onCustomizeDish: (dish: Dish) => void;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: `Akwaaba! I’m the ${RESTAURANT_CONFIG.name} assistant. Ask me for recommendations by budget in cedis or spice level, what a Ghanaian dish tastes like, delivery fees around Accra, or opening hours.`,
  mode: 'demo',
  timestamp: Date.now(),
};

function canUseServerChatApi(): boolean {
  if (import.meta.env.VITE_ENABLE_CHAT_API === 'true') return true;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function ChatWidget({ hidden, onAddDishToBag, onCustomizeDish }: ChatWidgetProps) {
  const reduced = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [mode, setMode] = useState<'live' | 'demo'>('demo');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  // Check once on mount whether a server-side AI key is configured (skip static hosts like GitHub Pages to avoid 404s)
  useEffect(() => {
    if (!canUseServerChatApi()) return;
    let active = true;
    fetch('/api/chat', { method: 'GET' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { mode?: string } | null) => {
        if (active && data?.mode === 'live') {
          setMode('live');
        }
      })
      .catch(() => {
        // Static hosting or offline — stays cleanly in demo mode
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }
  }, [messages, isOpen, isSending, reduced]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    let replyText = '';
    let recIds: string[] = [];
    let replyMode: 'live' | 'demo' = 'demo';

    if (canUseServerChatApi()) {
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            mode?: 'live' | 'demo';
            reply?: string;
            recommendedDishIds?: string[];
          };
          if (data.mode === 'live' && data.reply) {
            replyText = data.reply;
            recIds = Array.isArray(data.recommendedDishIds) ? data.recommendedDishIds : [];
            replyMode = 'live';
            setMode('live');
          }
        }
      } catch {
        // Gracefully fall through to grounded local demo engine
      }
    }

    if (!replyText) {
      const fallback = answerFromDemoConfig(trimmed);
      replyText = fallback.reply;
      recIds = fallback.recommendedDishIds;
      replyMode = 'demo';
      // Small natural delay only in demo mode when motion is enabled
      if (!reduced) {
        await new Promise((r) => window.setTimeout(r, 260));
      }
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: replyText,
        recommendedDishIds: recIds,
        mode: replyMode,
        timestamp: Date.now(),
      },
    ]);
    setIsSending(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  if (hidden && !isOpen) return null;

  return (
    <>
      {/* Floating circular chatbot launcher — positioned clear of main hero CTA */}
      <AnimatePresence>
        {!isOpen && !hidden && (
          <motion.button
            ref={launcherRef}
            type="button"
            onClick={() => setIsOpen(true)}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            aria-label={`Open ${RESTAURANT_CONFIG.name} chat assistant`}
            className="fixed bottom-4 right-3.5 sm:bottom-6 sm:right-6 z-40 w-[50px] h-[50px] sm:w-[56px] sm:h-[56px] rounded-full flex items-center justify-center text-[#FFFDF9] cta-glow"
            style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
          >
            <MessageCircle className="w-6 h-6" strokeWidth={2} aria-hidden="true" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Warm-white rounded chat panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="dialog"
            aria-modal="false"
            aria-label={`${RESTAURANT_CONFIG.name} assistant chat`}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            transition={reduced ? { duration: 0.16 } : { type: 'spring', stiffness: 360, damping: 30 }}
            className="fixed bottom-4 right-3 left-3 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:w-[376px] h-[min(76svh,580px)] rounded-[26px] flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--surface)',
              boxShadow: 'var(--shadow-panel)',
              border: '1px solid var(--border-subtle)',
              marginBottom: 'env(safe-area-inset-bottom)',
            }}
          >
            {/* Header */}
            <div
              className="px-5 py-4 flex items-center justify-between gap-3 shrink-0"
              style={{ borderBottom: '1px solid var(--border-subtle)' }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-[#FFFDF9]"
                  style={{ backgroundColor: 'var(--accent-fill)' }}
                  aria-hidden="true"
                >
                  <Sparkles className="w-4 h-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <p
                    className="text-[14.5px] font-semibold leading-tight truncate"
                    style={{ color: 'var(--ink)' }}
                  >
                    {RESTAURANT_CONFIG.name} Assistant
                  </p>
                  <p className="text-[11.5px] font-medium flex items-center gap-1.5 mt-0.5" style={{ color: 'var(--muted)' }}>
                    <span
                      className="w-1.5 h-1.5 rounded-full inline-block"
                      style={{ backgroundColor: mode === 'live' ? '#1E7A48' : 'var(--accent)' }}
                      aria-hidden="true"
                    />
                    {mode === 'live' ? 'Live AI · Menu grounded' : 'Demo mode · Menu answers'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  launcherRef.current?.focus();
                }}
                aria-label="Close chat assistant"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors"
                style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--ink)' }}
              >
                <X className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            {/* Messages */}
            <div
              className="flex-1 overflow-y-auto sheet-scroll px-4 py-4 space-y-3.5"
              aria-live="polite"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const recDishes = (msg.recommendedDishIds ?? [])
                  .map((id) => getDishById(id))
                  .filter((d): d is Dish => Boolean(d));

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] px-4 py-2.5 text-[13.5px] leading-relaxed ${
                        isUser ? 'rounded-[20px] rounded-br-[6px]' : 'rounded-[20px] rounded-bl-[6px]'
                      }`}
                      style={{
                        backgroundColor: isUser ? 'var(--ink)' : 'var(--bg)',
                        color: isUser ? '#FFFDF9' : 'var(--ink)',
                      }}
                    >
                      {msg.text}
                    </div>

                    {/* Interactive dish recommendation cards inside assistant replies */}
                    {!isUser && recDishes.length > 0 && (
                      <div className="mt-2 w-full max-w-[92%] space-y-2">
                        {recDishes.map((dish) => (
                          <div
                            key={dish.id}
                            className="flex items-center gap-3 p-2 pr-2.5 rounded-2xl"
                            style={{
                              backgroundColor: 'var(--bg)',
                              border: '1px solid var(--border-subtle)',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setIsOpen(false);
                                onCustomizeDish(dish);
                              }}
                              className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                            >
                              <img
                                src={dish.image}
                                alt=""
                                width={46}
                                height={46}
                                className="w-[46px] h-[46px] object-contain shrink-0 dish-thumb-shadow"
                              />
                              <span className="min-w-0 flex-1">
                                <span
                                  className="block text-[13px] font-semibold truncate"
                                  style={{ color: 'var(--ink)' }}
                                >
                                  {dish.name}
                                </span>
                                <span
                                  className="block text-[11.5px] tabular-price"
                                  style={{ color: 'var(--muted)' }}
                                >
                                  {formatPrice(dish.basePrice)} · {dish.spiceLevel}
                                </span>
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onAddDishToBag(dish)}
                              aria-label={`Add ${dish.name} to bag`}
                              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[#FFFDF9]"
                              style={{ backgroundColor: 'var(--accent-fill)' }}
                            >
                              <Plus className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {isSending && (
                <div className="flex items-start">
                  <div
                    className="px-4 py-2.5 rounded-[20px] rounded-bl-[6px] text-[13px]"
                    style={{ backgroundColor: 'var(--bg)', color: 'var(--muted)' }}
                  >
                    Thinking…
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Quick replies */}
            <div className="px-4 pb-2 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {QUICK_REPLIES.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  onClick={() => void sendMessage(qr)}
                  disabled={isSending}
                  className="shrink-0 px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors hover:brightness-95"
                  style={{
                    backgroundColor: 'var(--bg)',
                    color: 'var(--ink)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {qr}
                </button>
              ))}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="px-3.5 pt-1.5 pb-3.5 flex items-center gap-2 shrink-0"
            >
              <label htmlFor="chat-input" className="sr-only">
                Ask about menu, spice levels, or delivery
              </label>
              <input
                ref={inputRef}
                id="chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about dishes or budget…"
                autoComplete="off"
                className="flex-1 h-11 px-4 rounded-full text-[13.5px]"
                style={{
                  backgroundColor: 'var(--bg)',
                  color: 'var(--ink)',
                }}
              />
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                aria-label="Send message"
                className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 text-[#FFFDF9] transition-opacity disabled:opacity-40"
                style={{ backgroundColor: 'var(--accent-fill)' }}
              >
                <Send className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
