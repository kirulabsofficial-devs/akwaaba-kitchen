import type { RestaurantConfig } from '../types/restaurant';

/**
 * Single configuration file for Akwaaba Kitchen.
 * Edit restaurant name, location, WhatsApp number, delivery zones, menu, and prices here
 * to rebrand this demo for any Ghanaian restaurant.
 */
export const RESTAURANT_CONFIG: RestaurantConfig = {
  demoMode: true,
  demoLabel: 'Demo',
  name: 'Akwaaba Kitchen',
  tagline: 'Modern Ghanaian plates, cooked over charcoal and ready for Osu.',
  currency: {
    symbol: 'GH₵',
    code: 'GHS',
  },
  location: {
    neighborhood: 'Osu',
    city: 'Accra',
    country: 'Ghana',
    deliveryLabel: 'Deliver to Osu, Accra',
    address: '14 Oxford Street Lane, Osu, Accra',
    landmark: 'Two minutes past the Osu Shell fuel station, next to the mango tree',
    googleMapsUrl: 'https://maps.google.com/?q=Osu,+Accra,+Ghana',
  },
  contact: {
    // Set to a real WhatsApp number with country code and digits only (e.g. '233240000000')
    // to enable direct WhatsApp order links. Left empty intentionally for the demo.
    whatsappNumber: '',
    whatsappDisplay: '+233 (0) 24 000 0000',
    phoneDisplay: '+233 (0) 24 000 0000',
    phoneHref: 'tel:+233240000000',
    email: 'hello@akwaabakitchen.example',
  },
  hours: {
    summary: 'Open daily, 11:00 AM to 10:00 PM',
    schedule: [
      { days: 'Monday – Thursday', hours: '11:00 AM – 9:30 PM' },
      { days: 'Friday – Saturday', hours: '11:00 AM – 10:30 PM' },
      { days: 'Sunday', hours: '12:00 PM – 9:00 PM' },
    ],
  },
  deliveryAreas: [
    { name: 'Osu', fee: 15, etaMinutes: '25–35 min' },
    { name: 'Labone', fee: 18, etaMinutes: '30–40 min' },
    { name: 'Cantonments', fee: 20, etaMinutes: '30–45 min' },
    { name: 'Ridge', fee: 20, etaMinutes: '30–40 min' },
    { name: 'Airport Residential', fee: 25, etaMinutes: '35–50 min' },
    { name: 'East Legon', fee: 25, etaMinutes: '40–55 min' },
    { name: 'Dzorwulu', fee: 25, etaMinutes: '40–55 min' },
    { name: 'Spintex', fee: 35, etaMinutes: '50–70 min' },
  ],
  story: {
    headingStart: 'Cooked slow,',
    headingEnd: 'served warm in Osu.',
    body: 'Akwaaba Kitchen started as a neighborhood weekend table built around firewood jollof, charcoal-grilled tilapia, and home-brewed sobolo. Every dish is plated fresh on walnut boards and packed warm so Accra’s favorite flavors travel cleanly from our kitchen to your door.',
    image: './images/our-story.webp',
    imageAlt: 'Chef hands spooning smoky jollof rice from a cast-iron pot onto a dark walnut board in a sunlit Accra kitchen',
  },
  credit: {
    label: 'Demo website by',
    company: 'Kirulabs',
    url: 'https://kirulabs.com',
  },
  categories: [
    {
      id: 'rice',
      label: 'Jollof & Rice',
      shortLabel: 'Jollof & Rice',
      thumbnail: './images/jollof-chicken.webp',
      inHeroCarousel: true,
    },
    {
      id: 'grills',
      label: 'Grills',
      shortLabel: 'Grills',
      thumbnail: './images/banku-tilapia.webp',
      inHeroCarousel: true,
    },
    {
      id: 'soups',
      label: 'Soups & Stews',
      shortLabel: 'Soups & Stews',
      thumbnail: './images/fufu-light-soup.webp',
      inHeroCarousel: true,
    },
    {
      id: 'snacks',
      label: 'Snacks',
      shortLabel: 'Snacks',
      thumbnail: './images/kelewele.webp',
      inHeroCarousel: true,
    },
    {
      id: 'drinks',
      label: 'Drinks',
      shortLabel: 'Drinks',
      thumbnail: './images/sobolo.webp',
      inHeroCarousel: false,
    },
  ],
  defaultSizes: [
    { id: 'regular', label: 'Regular', note: 'Serves 1', priceDelta: 0 },
    { id: 'large', label: 'Large', note: 'Generous', priceDelta: 25 },
  ],
  extras: [
    {
      id: 'chicken',
      label: 'Extra chicken',
      shortLabel: 'Chicken',
      price: 5,
      image: './images/extra-chicken.webp',
      pieceCount: 3,
      pieceSizePx: 54,
      alt: 'Charcoal-grilled chicken piece',
    },
    {
      id: 'egg',
      label: 'Fried egg',
      shortLabel: 'Fried egg',
      price: 5,
      image: './images/extra-egg.webp',
      pieceCount: 2,
      pieceSizePx: 60,
      alt: 'Crispy-edged fried egg',
    },
    {
      id: 'plantain',
      label: 'Plantain',
      shortLabel: 'Plantain',
      price: 5,
      image: './images/extra-plantain.webp',
      pieceCount: 4,
      pieceSizePx: 50,
      alt: 'Fried ripe plantain slice',
    },
    {
      id: 'avocado',
      label: 'Avocado',
      shortLabel: 'Avocado',
      price: 5,
      image: './images/extra-avocado.webp',
      pieceCount: 3,
      pieceSizePx: 54,
      alt: 'Fresh sliced avocado',
    },
    {
      id: 'shito',
      label: 'Shito',
      shortLabel: 'Shito',
      price: 5,
      image: './images/extra-shito.webp',
      pieceCount: 2,
      pieceSizePx: 46,
      alt: 'Dark spiced Ghanaian shito sauce',
    },
  ],
  dishes: [
    {
      id: 'jollof-chicken',
      name: 'Smoky Jollof & Chicken',
      category: 'rice',
      shortIngredients: 'Smoky rice, grilled chicken, fried plantain',
      description:
        'Long-grain jasmine rice simmered slowly in blistered tomato, onion, ginger, and bay leaf stew for that classic Accra party smoke, paired with charcoal-grilled chicken, sweet ripe plantain, and crisp coleslaw.',
      culturalNote:
        'Ghanaian jollof is known for its deep smoky flavor (“kanzo”) and aromatic jasmine rice grains cooked directly in reduced pepper stew.',
      basePrice: 85,
      prepMinutes: 25,
      ratingDemo: 4.9,
      spiceLevel: 'Medium',
      image: './images/jollof-chicken.webp',
      imageAlt: 'Overhead view of smoky Ghanaian jollof rice with grilled chicken, fried plantain, and coleslaw on a walnut board',
      tags: ['signature', 'popular', 'rice', 'chicken', 'plantain'],
      customizable: true,
      featuredInHero: true,
      recommended: true,
    },
    {
      id: 'waakye',
      name: 'Waakye Supreme',
      category: 'rice',
      shortIngredients: 'Rice & beans, gari, spaghetti, egg, shito',
      description:
        'Fragrant sorghum-leaf rice and black-eyed peas served with soft yellow gari fortore, seasoned talia spaghetti, braised beef, a halved boiled egg, fresh tomato, avocado, and house dark shito.',
      culturalNote:
        'Waakye is Ghana’s beloved breakfast-to-lunch classic, cooked with dried red sorghum leaves for its signature burgundy color and earthy aroma.',
      basePrice: 75,
      prepMinutes: 20,
      ratingDemo: 4.8,
      spiceLevel: 'Medium',
      image: './images/waakye.webp',
      imageAlt: 'Overhead view of Ghanaian waakye with gari, spaghetti, egg, avocado, and shito on a dark walnut board',
      tags: ['popular', 'filling', 'beans', 'rice', 'egg'],
      customizable: true,
      featuredInHero: true,
      recommended: true,
    },
    {
      id: 'banku-tilapia',
      name: 'Banku & Grilled Tilapia',
      category: 'grills',
      shortIngredients: 'Whole charcoal tilapia, banku, green pepper',
      description:
        'Fresh whole tilapia marinated in ginger, garlic, rosemary, and anise, grilled slowly over hot charcoal and served with two smooth fermented corn-and-cassava banku balls, kpakpo shito pepper, and dark shito.',
      culturalNote:
        'One of Accra’s most iconic evening dishes — smoky charcoal fish eaten by hand with tangy, pillowy banku.',
      basePrice: 110,
      prepMinutes: 30,
      ratingDemo: 4.9,
      spiceLevel: 'Spicy',
      image: './images/banku-tilapia.webp',
      imageAlt: 'Overhead view of charcoal-grilled whole tilapia with two banku balls, red onions, and pepper sauces on a walnut board',
      tags: ['signature', 'popular', 'fish', 'grill', 'spicy'],
      sizes: [
        { id: 'regular', label: 'Single', note: '1 tilapia', priceDelta: 0 },
        { id: 'large', label: 'Sharing', note: '2 fish', priceDelta: 65 },
      ],
      customizable: true,
      featuredInHero: true,
      recommended: true,
    },
    {
      id: 'suya-beef',
      name: 'Suya Charcoal Beef',
      category: 'grills',
      shortIngredients: 'Yaji-spiced beef skewers, red onions, slaw',
      description:
        'Tender beef strips dusted in house-roasted peanut and ginger suya spice (yaji), seared over open flame and served with crisp red onion rings, cucumber, tomatoes, and fresh cabbage slaw.',
      culturalNote:
        'Also known locally as chichinga, suya gets its unmistakable nutty kick from roasted groundnuts blended with cloves, ginger, and cayenne.',
      basePrice: 95,
      prepMinutes: 20,
      ratingDemo: 4.8,
      spiceLevel: 'Spicy',
      image: './images/suya-beef.webp',
      imageAlt: 'Overhead view of peanut-spiced suya grilled beef skewers with red onions and slaw on a dark walnut board',
      tags: ['grill', 'beef', 'spicy', 'protein'],
      sizes: [
        { id: 'regular', label: 'Regular', note: '4 skewers', priceDelta: 0 },
        { id: 'large', label: 'Sharing', note: '8 skewers', priceDelta: 55 },
      ],
      customizable: true,
      featuredInHero: true,
      recommended: false,
    },
    {
      id: 'fufu-light-soup',
      name: 'Fufu & Light Soup',
      category: 'soups',
      shortIngredients: 'Pounded fufu, goat light soup, garden egg',
      description:
        'Silky hand-pounded cassava and green plantain fufu nestled in aromatic tomato, ginger, and basil light soup (nkrakra) with tender slow-braised goat meat and garden egg.',
      culturalNote:
        'Traditionally enjoyed on Sundays and celebratory afternoons across Ghana, light soup is comforting, herb-forward, and deeply savory.',
      basePrice: 95,
      prepMinutes: 30,
      ratingDemo: 4.9,
      spiceLevel: 'Medium',
      image: './images/fufu-light-soup.webp',
      imageAlt: 'Overhead view of smooth white fufu in rich terracotta light soup with goat meat inside a dark clay bowl',
      tags: ['traditional', 'popular', 'soup', 'goat', 'comfort'],
      sizes: [
        { id: 'regular', label: 'Single', note: '1 bowl', priceDelta: 0 },
        { id: 'large', label: 'Sharing', note: 'Large bowl', priceDelta: 35 },
      ],
      customizable: true,
      featuredInHero: true,
      recommended: true,
    },
    {
      id: 'red-red',
      name: 'Red-Red & Plantain',
      category: 'soups',
      shortIngredients: 'Black-eyed pea stew, palm oil, sweet plantain',
      description:
        'Slow-simmered black-eyed peas in warm golden-orange palm oil stew with sweet onion and mild aromatics, paired with generous slices of caramelized ripe fried plantain and light gari.',
      culturalNote:
        'Named for the vibrant red palm oil and golden fried plantain — a naturally plant-based Ghanaian comfort plate.',
      basePrice: 65,
      prepMinutes: 18,
      ratingDemo: 4.8,
      spiceLevel: 'Not spicy',
      image: './images/red-red.webp',
      imageAlt: 'Overhead view of golden-orange black-eyed pea red-red stew beside fried ripe plantain slices on a walnut board',
      tags: ['vegan', 'vegetarian', 'not spicy', 'mild', 'budget', 'plantain'],
      customizable: true,
      featuredInHero: true,
      recommended: true,
    },
    {
      id: 'kelewele',
      name: 'Kelewele',
      category: 'snacks',
      shortIngredients: 'Spiced fried plantain cubes, ginger, clove',
      description:
        'Ripe plantain cubes marinated in crushed fresh ginger, clove, nutmeg, and a gentle touch of cayenne, fried golden and served warm in a matte clay bowl.',
      culturalNote:
        'Accra’s favorite evening street snack — sweet, caramelized edges balanced by warm ginger spice and crisp golden corners.',
      basePrice: 40,
      prepMinutes: 15,
      ratingDemo: 4.9,
      spiceLevel: 'Mild',
      image: './images/kelewele.webp',
      imageAlt: 'Overhead view of golden ginger-spiced kelewele plantain cubes inside a dark earthenware bowl',
      tags: ['snack', 'vegan', 'budget', 'popular', 'mild', 'plantain'],
      sizes: [
        { id: 'regular', label: 'Regular', note: '1 bowl', priceDelta: 0 },
        { id: 'large', label: 'Large', note: 'Share bowl', priceDelta: 20 },
      ],
      customizable: true,
      featuredInHero: true,
      recommended: true,
    },
    {
      id: 'sobolo',
      name: 'Chilled Sobolo',
      category: 'drinks',
      shortIngredients: 'Hibiscus flower, pineapple peel, ginger, clove',
      description:
        'Deep ruby hibiscus petals steeped fresh with roasted pineapple peel, smashed ginger root, cloves, and negro pepper, served ice cold.',
      culturalNote:
        'Ghana’s refreshing ruby iced tea — tangy, lightly spiced, naturally caffeine-free, and the classic match for smoky jollof or kelewele.',
      basePrice: 25,
      prepMinutes: 5,
      ratingDemo: 4.9,
      spiceLevel: 'Not spicy',
      image: './images/sobolo.webp',
      imageAlt: 'Overhead view of an iced glass of deep ruby Ghanaian sobolo hibiscus drink on a dark walnut coaster',
      tags: ['drink', 'vegan', 'not spicy', 'cold', 'budget', 'popular'],
      sizes: [
        { id: 'regular', label: '350ml', note: 'Chilled cup', priceDelta: 0 },
        { id: 'large', label: '1 Litre', note: 'Share bottle', priceDelta: 30 },
      ],
      customizable: false,
      featuredInHero: false,
      recommended: true,
    },
  ],
};

export const HERO_CATEGORIES = RESTAURANT_CONFIG.categories.filter((c) => c.inHeroCarousel);

export function getDishById(id: string) {
  return RESTAURANT_CONFIG.dishes.find((d) => d.id === id);
}

export function getDishSizes(dishId: string) {
  const dish = getDishById(dishId);
  return dish?.sizes ?? RESTAURANT_CONFIG.defaultSizes;
}

export function getExtraById(id: string) {
  return RESTAURANT_CONFIG.extras.find((e) => e.id === id);
}
