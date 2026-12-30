export enum ProductCategory {
  Tableware = 'Tableware',
  Decor = 'Decor',
  Food = 'Food',
  Drinks = 'Drinks',
  Favors = 'Favors',
  Essentials = 'Essentials',
}

export enum PartyTheme {
  GardenBrunch = 'Garden Brunch',
  CocktailNight = 'Cocktail Night',
  DinnerParty = 'Dinner Party',
  BirthdayBash = 'Birthday Bash',
  MovieNight = 'Movie Night',
  Shower = 'Shower & Tea',
  Corporate = 'Corporate Team Event',
  WeddingReception = 'Wedding Reception',
}

export enum PartyVibe {
  Botanical = 'Botanical Minimal',
  Modern = 'Modern Slate',
  Candlelit = 'Classic Candlelit',
  Playful = 'Playful & Bright',
  Cozy = 'Cozy Neutral',
  Superhero = 'Superhero',
  Professional = 'Professional',
  GardenOutdoor = 'Garden/Outdoor',
}

export type PlannerStage = 'define' | 'review' | 'checkout';
export type FulfillmentMethod = 'pickup' | 'delivery';

export enum ItemTier {
  Essential = 'essential',
  Signature = 'signature',
  Luxe = 'luxe',
}

export type DietaryTag =
  | 'vegan'
  | 'gluten-free'
  | 'non-alcoholic'
  | 'eco-friendly'
  | 'reusable'
  | 'disposable';

export type VisualMotif =
  | 'plates'
  | 'napkins'
  | 'cups'
  | 'cutlery'
  | 'platter'
  | 'candles'
  | 'garland'
  | 'balloons'
  | 'runner'
  | 'vases'
  | 'disco'
  | 'grazing'
  | 'macarons'
  | 'crackers'
  | 'tarts'
  | 'popcorn'
  | 'drinks'
  | 'coupes'
  | 'carafe'
  | 'garnish'
  | 'icebucket'
  | 'oliveoil'
  | 'votives'
  | 'guestbook'
  | 'cards'
  | 'trivia'
  | 'seeds'
  | 'lights'
  | 'liners'
  | 'chiller'
  | 'cakestand'
  | 'tray';

export interface CatalogItem {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  price: number;
  unitSize: string;
  servingsPerPack: number;
  slot:
    | 'plates'
    | 'napkins'
    | 'cups'
    | 'cutlery'
    | 'centerpiece'
    | 'backdrop'
    | 'lighting'
    | 'mainFood'
    | 'snackFood'
    | 'dessert'
    | 'beverage'
    | 'barware'
    | 'favor'
    | 'activity'
    | 'cleanup'
    | 'serving';
  themes: PartyTheme[];
  tags: DietaryTag[];
  tier: ItemTier;
  colorway: string;
  accentHex: string;
  surfaceHex: string;
  motif: VisualMotif;
  imageUrl?: string;
  description: string;
  prepNote: string;
  altItemIds: string[];
}

export interface PartyBrief {
  title: string;
  guests: number;
  budget: number;
  theme: PartyTheme;
  vibe: PartyVibe;
  specialRequests: string;
  requiredTags: DietaryTag[];
  includeAlcoholFreeOnly: boolean;
  preferEco: boolean;
  includeFavors: boolean;
  includeDecor: boolean;
}

export interface PlannedItem {
  item: CatalogItem;
  quantity: number;
  reason: string;
  slotLabel: string;
  coverageCount: number;
}

export interface PartyPlan {
  brief: PartyBrief;
  items: PlannedItem[];
  totalCost: number;
  perGuestCost: number;
  budgetDelta: number; // positive = under budget, negative = over budget
  summaryNote: string;
  adjustmentsMade: string[];
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: string;
  highlights?: string[];
}

export interface CartItem {
  itemId: string;
  quantity: number;
}

export interface CustomListItem {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  quantity: number;
  unitSize: string;
}

export interface StarterBundle {
  id: string;
  name: string;
  subtitle: string;
  theme: PartyTheme;
  recommendedGuests: number;
  estimatedBudget: number;
  imageUrl: string;
  prompt: string;
  description: string;
  itemIds: { id: string; qty: number }[];
}

export interface ChecklistTask {
  id: string;
  phase: '1 Week Before' | '2 Days Before' | 'Morning Of' | 'Final Hour';
  label: string;
  sourceItem?: string;
  done: boolean;
}

export interface SavedPlanRecord {
  id: string;
  savedAt: string;
  brief: PartyBrief;
  items: { itemId: string; quantity: number }[];
  totalCost: number;
}

export interface OrderRecord {
  orderNumber: string;
  placedAt: string;
  hostName: string;
  eventDate: string;
  fulfillment: FulfillmentMethod;
  notes?: string;
  items: { name: string; unitSize: string; quantity: number; lineTotal: number }[];
  subtotal: number;
  estimatedDelivery: string;
}

export type ActiveView = 'planner' | 'catalog' | 'bundles' | 'checklist';
