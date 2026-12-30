# Akwaaba Kitchen — Kirulabs Restaurant Demo

A mobile-first interactive ordering demo for Ghanaian restaurants in Accra, built with React, TypeScript, Tailwind CSS, and Framer Motion.

> **Demo notice:** Akwaaba Kitchen is a fictional restaurant. Ratings, phone numbers, delivery fees, and orders are for demonstration only, and no real order or payment is collected.

## Customize everything from one file

Edit [`src/config/restaurantConfig.ts`](src/config/restaurantConfig.ts) to update:

- Restaurant name, tagline, and demo badge
- Accra neighborhood, address, landmark, and Google Maps link
- WhatsApp number (`contact.whatsappNumber`, digits only with country code — e.g. `'233240000000'`. Leave empty `''` in demo mode so WhatsApp does not open)
- Phone number and email
- Opening hours and delivery neighborhoods with fees and ETAs
- Categories, sizes, GH₵5 extras, dishes, spice levels, cultural notes, and prices

## Run locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run typecheck
npm run build
```

## AI Chatbot (Live AI + Demo Mode)

The chat assistant calls `POST /api/chat` (served locally by Vite middleware in `vite.config.ts` and deployable as a serverless function via `api/chat.ts`).

- **Demo mode (default):** With no API key set, the assistant answers strictly from `src/config/restaurantConfig.ts` (recommendations by budget in cedis or spice preference, dish explainers, delivery fees, opening hours) and labels itself **Demo mode**.
- **Live AI mode (optional):** Set one server-side environment variable (`GEMINI_API_KEY`, `OPENAI_API_KEY`, or `ANTHROPIC_API_KEY` — see `.env.example`). Never expose API keys with a `VITE_` prefix.
