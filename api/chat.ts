/**
 * Server-side AI chat handler for Akwaaba Kitchen.
 * Compatible with Vite dev/preview middleware (see vite.config.ts) and
 * serverless Node/Vercel deployments (default export below).
 *
 * Security: API keys are read strictly from server environment variables
 * (GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY). Never prefix with VITE_.
 */
import { RESTAURANT_CONFIG } from '../src/config/restaurantConfig.ts';

interface ChatPayload {
  message?: unknown;
  history?: Array<{ role?: string; text?: string }>;
}

interface ChatResponsePayload {
  mode: 'live' | 'demo';
  reply?: string;
  recommendedDishIds?: string[];
  reason?: string;
}

const VALID_DISH_IDS = new Set(RESTAURANT_CONFIG.dishes.map((d) => d.id));

function buildSystemPrompt(): string {
  const menuLines = RESTAURANT_CONFIG.dishes.map(
    (d) =>
      `- id="${d.id}" | ${d.name} | ${RESTAURANT_CONFIG.currency.symbol}${d.basePrice} | category=${d.category} | spice=${d.spiceLevel} | prep=${d.prepMinutes} min | ${d.shortIngredients} | note=${d.culturalNote}`
  );
  const extrasLines = RESTAURANT_CONFIG.extras.map(
    (e) => `- ${e.label}: +${RESTAURANT_CONFIG.currency.symbol}${e.price}`
  );
  const areasLines = RESTAURANT_CONFIG.deliveryAreas.map(
    (a) => `- ${a.name}: ${RESTAURANT_CONFIG.currency.symbol}${a.fee} (${a.etaMinutes})`
  );
  const hoursLines = RESTAURANT_CONFIG.hours.schedule.map((h) => `- ${h.days}: ${h.hours}`);

  return [
    `You are the friendly assistant for ${RESTAURANT_CONFIG.name}, a fictional demo Ghanaian restaurant in ${RESTAURANT_CONFIG.location.neighborhood}, ${RESTAURANT_CONFIG.location.city}.`,
    `Answer ONLY from the restaurant data below. Never invent dishes, prices, addresses, or phone numbers.`,
    `Keep replies warm, concise (2-4 short sentences max), plain active English, and helpful.`,
    `If recommending dishes, pick up to 3 exact dish ids from the menu below.`,
    `Mention prices using ${RESTAURANT_CONFIG.currency.symbol} (Ghana cedis).`,
    `Remind guests gently that this is a demo and no real payment or live order is placed if they ask to pay or confirm an order.`,
    ``,
    `MENU:`,
    ...menuLines,
    ``,
    `CUSTOMIZATION EXTRAS (all ${RESTAURANT_CONFIG.currency.symbol}5 each):`,
    ...extrasLines,
    ``,
    `DELIVERY AREAS & FEES:`,
    ...areasLines,
    ``,
    `LOCATION: ${RESTAURANT_CONFIG.location.address} (${RESTAURANT_CONFIG.location.landmark})`,
    `OPENING HOURS:`,
    ...hoursLines,
    `PAYMENT PREFERENCES (no online payment collected in demo): Mobile Money (MTN MoMo or Telecel Cash) or Cash on delivery/pickup.`,
    `CONTACT: Phone ${RESTAURANT_CONFIG.contact.phoneDisplay} | WhatsApp ${
      RESTAURANT_CONFIG.contact.whatsappNumber
        ? RESTAURANT_CONFIG.contact.whatsappDisplay
        : 'not configured in this demo'
    }`,
    ``,
    `Respond strictly with valid JSON matching: {"reply": string, "recommendedDishIds": string[]}`,
  ].join('\n');
}

function parseModelJson(raw: string): { reply: string; recommendedDishIds: string[] } | null {
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned) as { reply?: unknown; recommendedDishIds?: unknown };
  if (typeof parsed.reply !== 'string' || !parsed.reply.trim()) return null;
  const ids = Array.isArray(parsed.recommendedDishIds)
    ? parsed.recommendedDishIds
        .filter((id): id is string => typeof id === 'string' && VALID_DISH_IDS.has(id))
        .slice(0, 3)
    : [];
  return { reply: parsed.reply.trim(), recommendedDishIds: ids };
}

async function callGemini(apiKey: string, userMessage: string, historyText: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: buildSystemPrompt() }] },
      contents: [
        {
          role: 'user',
          parts: [{ text: historyText ? `${historyText}\nUser: ${userMessage}` : userMessage }],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 320,
        responseMimeType: 'application/json',
      },
    }),
  });
  if (!res.ok) throw new Error(`Gemini status ${res.status}`);
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return parseModelJson(text);
}

async function callOpenAI(apiKey: string, userMessage: string, historyText: string) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.4,
      max_tokens: 320,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        {
          role: 'user',
          content: historyText ? `${historyText}\nUser: ${userMessage}` : userMessage,
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI status ${res.status}`);
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content ?? '';
  return parseModelJson(text);
}

async function callAnthropic(apiKey: string, userMessage: string, historyText: string) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-3-5-haiku-latest',
      max_tokens: 320,
      system: buildSystemPrompt(),
      messages: [
        {
          role: 'user',
          content: historyText ? `${historyText}\nUser: ${userMessage}` : userMessage,
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic status ${res.status}`);
  const data = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const text = data.content?.find((c) => c.type === 'text')?.text ?? '';
  return parseModelJson(text);
}

export async function handleChatRequest(
  rawBody: unknown
): Promise<{ status: number; body: ChatResponsePayload }> {
  const payload = (rawBody ?? {}) as ChatPayload;
  const userMessage = typeof payload.message === 'string' ? payload.message.trim().slice(0, 500) : '';
  if (!userMessage) {
    return { status: 400, body: { mode: 'demo', reason: 'Empty message' } };
  }

  const historyText = Array.isArray(payload.history)
    ? payload.history
        .slice(-6)
        .filter((h) => h && typeof h.text === 'string')
        .map((h) => `${h.role === 'assistant' ? 'Assistant' : 'User'}: ${String(h.text).slice(0, 240)}`)
        .join('\n')
    : '';

  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;

  if (!geminiKey && !openaiKey && !anthropicKey) {
    return { status: 200, body: { mode: 'demo', reason: 'No API key configured on server' } };
  }

  try {
    const result = geminiKey
      ? await callGemini(geminiKey, userMessage, historyText)
      : openaiKey
        ? await callOpenAI(openaiKey, userMessage, historyText)
        : await callAnthropic(anthropicKey!, userMessage, historyText);

    if (!result) {
      return { status: 200, body: { mode: 'demo', reason: 'Fallback after invalid model payload' } };
    }
    return {
      status: 200,
      body: {
        mode: 'live',
        reply: result.reply,
        recommendedDishIds: result.recommendedDishIds,
      },
    };
  } catch {
    return { status: 200, body: { mode: 'demo', reason: 'Provider request failed; using demo engine' } };
  }
}

export default async function handler(
  req: { method?: string; body?: unknown },
  res: { status: (code: number) => { json: (data: unknown) => void }; setHeader: (k: string, v: string) => void }
) {
  if (req.method === 'GET') {
    const hasLiveKey = Boolean(
      process.env.OPENAI_API_KEY ||
        process.env.GEMINI_API_KEY ||
        process.env.ANTHROPIC_API_KEY
    );
    res.status(200).json({ mode: hasLiveKey ? 'live' : 'demo' });
    return;
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const result = await handleChatRequest(req.body);
  res.status(result.status).json(result.body);
}
