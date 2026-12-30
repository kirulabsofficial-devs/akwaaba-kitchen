export type CategoryId = 'rice' | 'grills' | 'soups' | 'snacks' | 'drinks';

export type HeroCategoryId = 'rice' | 'grills' | 'soups' | 'snacks';

export type SpiceLevel = 'Not spicy' | 'Mild' | 'Medium' | 'Spicy';

export type SizeId = 'regular' | 'large';

export type ExtraId = 'chicken' | 'egg' | 'plantain' | 'avocado' | 'shito';

export type PaymentMethod = 'mtn_momo' | 'telecel_cash' | 'cash';

export type FulfillmentType = 'delivery' | 'pickup';

export interface CategoryConfig {
  id: CategoryId;
  label: string;
  shortLabel: string;
  thumbnail: string;
  inHeroCarousel: boolean;
}

export interface SizeOption {
  id: SizeId;
  label: string;
  note: string;
  priceDelta: number;
}

export interface ExtraTopping {
  id: ExtraId;
  label: string;
  shortLabel: string;
  price: number;
  image: string;
  /** Number of pieces animated onto the dish when added */
  pieceCount: number;
  pieceSizePx: number;
  alt: string;
}

export interface Dish {
  id: string;
  name: string;
  category: CategoryId;
  shortIngredients: string;
  description: string;
  culturalNote: string;
  basePrice: number;
  prepMinutes: number;
  ratingDemo: number;
  spiceLevel: SpiceLevel;
  image: string;
  imageAlt: string;
  tags: string[];
  /** Custom size labels/price deltas (defaults to restaurantConfig.defaultSizes) */
  sizes?: SizeOption[];
  /** Whether extras can be added in the customization view */
  customizable?: boolean;
  /** Featured in the hero carousel */
  featuredInHero?: boolean;
  /** Recommended badge for chatbot/menu highlights */
  recommended?: boolean;
}

export interface DeliveryArea {
  name: string;
  fee: number;
  etaMinutes: string;
}

export interface OpeningHourRow {
  days: string;
  hours: string;
}

export interface RestaurantConfig {
  demoMode: boolean;
  demoLabel: string;
  name: string;
  tagline: string;
  currency: {
    symbol: string;
    code: string;
  };
  location: {
    neighborhood: string;
    city: string;
    country: string;
    deliveryLabel: string;
    address: string;
    landmark: string;
    googleMapsUrl: string;
  };
  contact: {
    /** Digits only with country code, e.g. '233240000000'. Leave empty '' in demo mode. */
    whatsappNumber: string;
    whatsappDisplay: string;
    phoneDisplay: string;
    phoneHref: string;
    email: string;
  };
  hours: {
    summary: string;
    schedule: OpeningHourRow[];
  };
  deliveryAreas: DeliveryArea[];
  story: {
    headingStart: string;
    headingEnd: string;
    body: string;
    image: string;
    imageAlt: string;
  };
  credit: {
    label: string;
    company: string;
    url: string;
  };
  categories: CategoryConfig[];
  defaultSizes: SizeOption[];
  extras: ExtraTopping[];
  dishes: Dish[];
}

export interface BagItem {
  key: string;
  dishId: string;
  name: string;
  image: string;
  sizeId: SizeId;
  sizeLabel: string;
  extras: ExtraId[];
  unitPrice: number;
  quantity: number;
}

export interface CheckoutFormState {
  fulfillment: FulfillmentType;
  customerName: string;
  phone: string;
  area: string;
  landmark: string;
  paymentMethod: PaymentMethod;
  note: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedDishIds?: string[];
  mode?: 'live' | 'demo';
  timestamp: number;
}
