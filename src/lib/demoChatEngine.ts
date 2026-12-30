import { RESTAURANT_CONFIG } from '../config/restaurantConfig';
import { formatPrice } from './format';

export interface DemoChatResult {
  reply: string;
  recommendedDishIds: string[];
}

export const QUICK_REPLIES = [
  'What do you recommend?',
  'Something not spicy',
  'Do you deliver to East Legon?',
  'What are your opening hours?',
] as const;

export function answerFromDemoConfig(rawInput: string): DemoChatResult {
  const q = rawInput.trim().toLowerCase();
  const dishes = RESTAURANT_CONFIG.dishes;

  // 1. Opening hours
  if (/(hour|open|close|when|time|schedule|today|sunday|friday|saturday)/i.test(q)) {
    const schedule = RESTAURANT_CONFIG.hours.schedule
      .map((s) => `${s.days}: ${s.hours}`)
      .join('; ');
    return {
      reply: `We are open at ${RESTAURANT_CONFIG.location.address}. ${schedule}. This is a demo restaurant schedule.`,
      recommendedDishIds: [],
    };
  }

  // 2. Delivery area checks
  const matchedArea = RESTAURANT_CONFIG.deliveryAreas.find((area) =>
    q.includes(area.name.toLowerCase())
  );
  if (matchedArea) {
    return {
      reply: `Yes, we deliver to ${matchedArea.name}. Demo delivery fee is ${formatPrice(
        matchedArea.fee
      )} with an estimated arrival time of ${matchedArea.etaMinutes}.`,
      recommendedDishIds: ['jollof-chicken', 'banku-tilapia'],
    };
  }

  if (/(deliver|delivery|area|zone|where|fee|east legon|spintex|madina|tema|cantonment)/i.test(q)) {
    if (/(madina|tema|kasoa|kumasi|takoradi|cape coast)/i.test(q)) {
      const supported = RESTAURANT_CONFIG.deliveryAreas.map((a) => a.name).join(', ');
      return {
        reply: `Right now this demo covers central Accra areas: ${supported}. You can also choose pickup in ${RESTAURANT_CONFIG.location.neighborhood}.`,
        recommendedDishIds: [],
      };
    }
    const list = RESTAURANT_CONFIG.deliveryAreas
      .slice(0, 6)
      .map((a) => `${a.name} (${formatPrice(a.fee)})`)
      .join(', ');
    return {
      reply: `We deliver across Accra from ${RESTAURANT_CONFIG.location.neighborhood}, including ${list}, plus Dzorwulu and Spintex.`,
      recommendedDishIds: [],
    };
  }

  // 3. Payment / WhatsApp / Contact / Location
  if (/(pay|momo|mobile money|telecel|vodafone|cash|card)/i.test(q)) {
    return {
      reply: `In your bag you can pick Mobile Money (MTN MoMo or Telecel Cash) or cash on delivery or pickup. Because this is a demo, no real payment is collected.`,
      recommendedDishIds: [],
    };
  }

  if (/(location|address|map|find you|contact|phone|whatsapp|call)/i.test(q)) {
    return {
      reply: `Find us at ${RESTAURANT_CONFIG.location.address} (${RESTAURANT_CONFIG.location.landmark}). Phone: ${RESTAURANT_CONFIG.contact.phoneDisplay}. No real WhatsApp order is sent in this demo.`,
      recommendedDishIds: [],
    };
  }

  // 4. Explain specific Ghanaian dishes
  const dishExplainers: Array<{ match: RegExp; id: string }> = [
    { match: /jollof/i, id: 'jollof-chicken' },
    { match: /waakye/i, id: 'waakye' },
    { match: /tilapia|banku/i, id: 'banku-tilapia' },
    { match: /suya|chichinga|beef/i, id: 'suya-beef' },
    { match: /fufu|light soup|nkrakra|goat/i, id: 'fufu-light-soup' },
    { match: /red[\s-]?red|bean/i, id: 'red-red' },
    { match: /kelewele/i, id: 'kelewele' },
    { match: /sobolo|hibiscus/i, id: 'sobolo' },
  ];

  const isExplainQuery = /(what is|what's|explain|tell me about|how is|ingredients|about)/i.test(q);
  const directDish = dishExplainers.find((d) => d.match.test(q));
  if (directDish && (isExplainQuery || q.split(/\s+/).length <= 4)) {
    const dish = dishes.find((d) => d.id === directDish.id);
    if (dish) {
      return {
        reply: `${dish.name} (${formatPrice(dish.basePrice)}, ${dish.spiceLevel.toLowerCase()}): ${dish.culturalNote} You can add it below or customize it in the hero.`,
        recommendedDishIds: [dish.id],
      };
    }
  }

  // 5. Budget in cedis (e.g. "under 50 cedis", "below GH₵90", "for 60")
  const budgetMatch = q.match(/(?:under|below|less than|max|budget|for|around)\s*(?:gh[₵c]|cedis?|₵)?\s*(\d{2,3})/i)
    ?? q.match(/(\d{2,3})\s*(?:cedis?|ghs|gh₵)/i);
  if (budgetMatch) {
    const maxBudget = Number(budgetMatch[1]);
    const affordable = dishes
      .filter((d) => d.basePrice <= maxBudget)
      .sort((a, b) => b.basePrice - a.basePrice)
      .slice(0, 3);
    if (affordable.length > 0) {
      return {
        reply: `Here are the best options from our menu at or under ${formatPrice(maxBudget)}. Tap any item to add it straight to your bag.`,
        recommendedDishIds: affordable.map((d) => d.id),
      };
    }
    const cheapest = [...dishes].sort((a, b) => a.basePrice - b.basePrice).slice(0, 2);
    return {
      reply: `Our lowest-priced items start at ${formatPrice(
        cheapest[0].basePrice
      )}. Here are the most budget-friendly picks right now.`,
      recommendedDishIds: cheapest.map((d) => d.id),
    };
  }

  if (/(cheap|affordable|budget|snack|light bite)/i.test(q)) {
    return {
      reply: `For something light and easy on the pocket, try Kelewele (${formatPrice(40)}), Chilled Sobolo (${formatPrice(25)}), or Red-Red & Plantain (${formatPrice(65)}).`,
      recommendedDishIds: ['kelewele', 'sobolo', 'red-red'],
    };
  }

  // 6. Drinks
  if (/(drink|beverage|cold|thirst|juice|refresh)/i.test(q)) {
    return {
      reply: `We serve Chilled Sobolo (hibiscus flower, pineapple peel, ginger, and clove) for ${formatPrice(25)} (350ml) or ${formatPrice(55)} (1 Litre share bottle).`,
      recommendedDishIds: ['sobolo'],
    };
  }

  // 7. Spice preferences
  if (/(not spicy|no pepper|non[\s-]?spicy|mild|zero spice|kid|gentle|no heat)/i.test(q)) {
    return {
      reply: `Red-Red & Plantain and Chilled Sobolo have zero pepper heat, and Kelewele brings only a gentle warm ginger kick without hot chili.`,
      recommendedDishIds: ['red-red', 'kelewele', 'sobolo'],
    };
  }

  if (/(spicy|hot|pepper|fiery|kick)/i.test(q)) {
    return {
      reply: `If you like real heat, Banku & Grilled Tilapia comes with fresh green kpakpo shito and dark shito, and Suya Charcoal Beef brings nutty yaji pepper.`,
      recommendedDishIds: ['banku-tilapia', 'suya-beef'],
    };
  }

  // 8. Vegan / vegetarian
  if (/(vegan|vegetarian|plant[\s-]?based|meatless|no meat)/i.test(q)) {
    return {
      reply: `Red-Red & Plantain and Kelewele are naturally plant-based, and both Sobolo and Asaana are vegan-friendly drinks.`,
      recommendedDishIds: ['red-red', 'kelewele', 'sobolo'],
    };
  }

  // 9. Extras / customization
  if (/(extra|topping|add[\s-]?on|customize|shito|avocado|egg|plantain)/i.test(q)) {
    const names = RESTAURANT_CONFIG.extras.map((e) => e.label).join(', ');
    return {
      reply: `Every main dish can be customized in Regular or Large sizes with optional ${names} at ${formatPrice(
        5
      )} each.`,
      recommendedDishIds: ['jollof-chicken'],
    };
  }

  // 10. Recommendations / default
  if (/(recommend|popular|best|favorite|favourite|suggest|what should|hungry|craving|menu)/i.test(q)) {
    return {
      reply: `Most guests start with Smoky Jollof & Chicken, Banku & Grilled Tilapia, or Waakye Supreme. Tap any dish below to add it to your bag.`,
      recommendedDishIds: ['jollof-chicken', 'banku-tilapia', 'waakye'],
    };
  }

  return {
    reply: `I can recommend dishes from the ${RESTAURANT_CONFIG.name} demo menu by budget in cedis or spice level, explain Ghanaian dishes like waakye or banku, and share delivery fees or opening hours.`,
    recommendedDishIds: ['jollof-chicken', 'red-red', 'kelewele'],
  };
}
