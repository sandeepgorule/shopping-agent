import { CATALOG, CATALOG_BY_ID } from '../data/catalog';
import {
  CatalogItem,
  CartItem,
  ChecklistTask,
  DietaryTag,
  ItemTier,
  PartyBrief,
  PartyPlan,
  PartyTheme,
  PartyVibe,
  PlannedItem,
  ProductCategory,
} from '../types/party';

export const DEFAULT_BRIEF: PartyBrief = {
  title: 'Garden Brunch',
  guests: 18,
  budget: 220,
  theme: PartyTheme.GardenBrunch,
  vibe: PartyVibe.Botanical,
  specialRequests: 'Keep food vegan and favor eco-friendly plates for easy cleanup.',
  requiredTags: ['vegan', 'eco-friendly'],
  includeAlcoholFreeOnly: true,
  preferEco: true,
  includeFavors: true,
  includeDecor: true,
};

const SLOT_LABELS: Record<CatalogItem['slot'], string> = {
  plates: 'Plates',
  napkins: 'Napkins',
  cups: 'Drinkware',
  cutlery: 'Cutlery',
  centerpiece: 'Table Centerpiece',
  backdrop: 'Backdrop & Accents',
  lighting: 'Lighting',
  mainFood: 'Main Grazing',
  snackFood: 'Savory Snack',
  dessert: 'Sweet Bite',
  beverage: 'Drinks',
  barware: 'Bar Setup',
  favor: 'Guest Favors',
  activity: 'Table Activity',
  cleanup: 'Cleanup',
  serving: 'Serving Gear',
};

const THEME_TITLE_MAP: Record<PartyTheme, string> = {
  [PartyTheme.GardenBrunch]: 'Garden Brunch',
  [PartyTheme.CocktailNight]: 'Cocktail Soirée',
  [PartyTheme.DinnerParty]: 'Candlelit Dinner',
  [PartyTheme.BirthdayBash]: 'Birthday Gathering',
  [PartyTheme.MovieNight]: 'Cozy Movie Night',
  [PartyTheme.Shower]: 'Celebration Tea',
  [PartyTheme.Corporate]: 'Corporate Team Event',
  [PartyTheme.WeddingReception]: 'Wedding Reception',
};

const THEME_SLOTS: Record<PartyTheme, CatalogItem['slot'][]> = {
  [PartyTheme.GardenBrunch]: [
    'plates',
    'napkins',
    'cups',
    'cutlery',
    'centerpiece',
    'mainFood',
    'dessert',
    'beverage',
    'favor',
    'cleanup',
  ],
  [PartyTheme.CocktailNight]: [
    'napkins',
    'cups',
    'lighting',
    'backdrop',
    'mainFood',
    'snackFood',
    'beverage',
    'barware',
    'activity',
    'cleanup',
  ],
  [PartyTheme.DinnerParty]: [
    'plates',
    'napkins',
    'cups',
    'cutlery',
    'centerpiece',
    'lighting',
    'mainFood',
    'dessert',
    'beverage',
    'activity',
    'favor',
  ],
  [PartyTheme.BirthdayBash]: [
    'plates',
    'napkins',
    'cups',
    'cutlery',
    'backdrop',
    'lighting',
    'snackFood',
    'dessert',
    'beverage',
    'favor',
    'cleanup',
  ],
  [PartyTheme.MovieNight]: [
    'plates',
    'napkins',
    'cups',
    'lighting',
    'snackFood',
    'dessert',
    'beverage',
    'serving',
    'cleanup',
  ],
  [PartyTheme.Shower]: [
    'plates',
    'napkins',
    'cups',
    'cutlery',
    'centerpiece',
    'backdrop',
    'mainFood',
    'dessert',
    'beverage',
    'favor',
    'activity',
  ],
  [PartyTheme.Corporate]: [
    'plates',
    'napkins',
    'cups',
    'cutlery',
    'mainFood',
    'snackFood',
    'dessert',
    'beverage',
    'serving',
    'activity',
    'cleanup',
  ],
  [PartyTheme.WeddingReception]: [
    'plates',
    'napkins',
    'cups',
    'cutlery',
    'centerpiece',
    'lighting',
    'mainFood',
    'dessert',
    'beverage',
    'barware',
    'activity',
    'favor',
    'cleanup',
  ],
};

function tierRank(tier: ItemTier): number {
  if (tier === ItemTier.Essential) return 0;
  if (tier === ItemTier.Signature) return 1;
  return 2;
}

export function formatCurrency(value: number): string {
  return `$${value.toFixed(value % 1 === 0 ? 0 : 2)}`;
}

function getScaleQuantity(item: CatalogItem, guests: number): number {
  if (
    item.slot === 'lighting' ||
    item.slot === 'backdrop' ||
    item.slot === 'barware' ||
    item.slot === 'activity' ||
    item.slot === 'cleanup' ||
    item.slot === 'serving'
  ) {
    return guests > 28 ? 2 : 1;
  }
  if (item.slot === 'centerpiece') {
    return Math.max(1, Math.ceil(guests / Math.max(10, item.servingsPerPack)));
  }
  // Consumables & dining gear include a ~10% buffer so hosts never run short.
  const bufferedGuests = Math.ceil(guests * (item.category === 'Tableware' ? 1.05 : 1.0));
  return Math.max(1, Math.ceil(bufferedGuests / Math.max(1, item.servingsPerPack)));
}

function scoreCandidate(item: CatalogItem, brief: PartyBrief, preferredTier: 'low' | 'mid' | 'high'): number {
  let score = 0;

  if (item.themes.includes(brief.theme)) {
    score += 18;
  }

  for (const tag of brief.requiredTags) {
    if (item.tags.includes(tag)) {
      score += 14;
    } else if (tag === 'vegan' && item.category === 'Food') {
      score -= 30;
    } else if (tag === 'gluten-free' && item.category === 'Food') {
      score -= 28;
    } else if (tag === 'non-alcoholic' && item.category === 'Drinks') {
      score -= 20;
    }
  }

  if (brief.preferEco && item.tags.includes('eco-friendly')) {
    score += 9;
  }

  // Apply visual vibe preferences
  if (brief.vibe === PartyVibe.Botanical) {
    if (['dc-vases-bud', 'fv-seeds-botanical', 'dr-spritz-botanical', 'fd-grazing-vegan', 'tw-napkins-linen'].includes(item.id)) {
      score += 11;
    }
  } else if (brief.vibe === PartyVibe.Candlelit) {
    if (['dc-candles-taper', 'tw-plates-stone', 'tw-napkins-cotton', 'tw-cutlery-satin', 'fv-votives-soy', 'fv-oliveoil-mini'].includes(item.id)) {
      score += 12;
    }
  } else if (brief.vibe === PartyVibe.Playful) {
    if (['dc-balloons-arch', 'dc-garland-honeycomb', 'dc-disco-mini', 'fd-popcorn-bar', 'fd-macarons-gf'].includes(item.id)) {
      score += 12;
    }
  } else if (brief.vibe === PartyVibe.Modern) {
    if (['tw-plates-matte', 'tw-cups-fluted', 'tw-coupes-ribbed', 'dr-icebucket-steel', 'tw-cutlery-satin', 'dc-runner-linen'].includes(item.id)) {
      score += 12;
    }
  } else if (brief.vibe === PartyVibe.Cozy) {
    if (['dc-lights-string', 'fd-popcorn-bar', 'fd-tarts-mini', 'tw-napkins-kraft', 'fv-trivia-deck'].includes(item.id)) {
      score += 12;
    }
  } else if (brief.vibe === PartyVibe.Superhero) {
    if (['dc-balloons-arch', 'dc-garland-honeycomb', 'dc-disco-mini', 'fd-popcorn-bar', 'dr-soda-ginger', 'fv-trivia-deck'].includes(item.id)) {
      score += 12;
    }
  } else if (brief.vibe === PartyVibe.Professional) {
    if (
      [
        'tw-plates-matte',
        'tw-napkins-linen',
        'tw-cups-clear',
        'tw-cutlery-satin',
        'dc-runner-linen',
        'fd-grazing-classic',
        'fd-grazing-vegan',
        'fd-crackers-box',
        'fd-macarons-gf',
        'dr-coldbrew-carafe',
        'fv-cards-place',
        'es-tray-woven',
        'es-liners-eco',
      ].includes(item.id)
    ) {
      score += 12;
    }
  } else if (brief.vibe === PartyVibe.GardenOutdoor) {
    if (
      [
        'dc-lights-string',
        'dc-vases-bud',
        'dc-runner-linen',
        'fv-seeds-botanical',
        'dr-spritz-botanical',
        'tw-plates-palm',
        'tw-cups-fluted',
        'es-chiller-tub',
        'fv-cards-place',
        'fd-grazing-vegan',
        'fd-macarons-gf',
      ].includes(item.id)
    ) {
      score += 12;
    }
  }

  // Favor disposable tableware when special requests ask for easy cleanup
  const reqLower = (brief.specialRequests || '').toLowerCase();
  if ((reqLower.includes('easy cleanup') || reqLower.includes('disposable') || reqLower.includes('no dishes')) && item.tags.includes('disposable')) {
    score += 12;
  }

  const rank = tierRank(item.tier);
  if (preferredTier === 'low') {
    score += (2 - rank) * 8;
  } else if (preferredTier === 'mid') {
    score += rank === 1 ? 8 : rank === 0 ? 4 : 2;
  } else {
    score += rank * 8;
  }

  return score;
}

function pickBestForSlot(
  slot: CatalogItem['slot'],
  brief: PartyBrief,
  preferredTier: 'low' | 'mid' | 'high',
  excludedIds: string[],
  swapOverrides: Record<string, string>
): CatalogItem | null {
  const overrideId = swapOverrides[slot];
  if (overrideId && CATALOG_BY_ID[overrideId] && !excludedIds.includes(overrideId)) {
    return CATALOG_BY_ID[overrideId];
  }

  const candidates = CATALOG.filter((item) => item.slot === slot && !excludedIds.includes(item.id));
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => scoreCandidate(b, brief, preferredTier) - scoreCandidate(a, brief, preferredTier));
  return candidates[0];
}

function buildReason(item: CatalogItem, quantity: number, guests: number, brief: PartyBrief): string {
  const parts: string[] = [];
  if (item.slot === 'plates' || item.slot === 'napkins' || item.slot === 'cups' || item.slot === 'cutlery') {
    parts.push(`${quantity} × ${item.unitSize} covers ${guests} guests with spare buffer`);
  } else if (item.category === 'Food') {
    const matchedDietary = brief.requiredTags.filter((t) => (t === 'vegan' || t === 'gluten-free') && item.tags.includes(t));
    if (matchedDietary.length > 0) {
      parts.push(`Matches ${matchedDietary.join(' & ')} preference`);
    } else {
      parts.push(`Sized for ${guests} guests (${quantity} × ${item.unitSize})`);
    }
  } else if (item.category === 'Drinks') {
    if (item.id === 'dr-coldbrew-carafe') {
      parts.push(`Coffee service scaled to ${guests} guests`);
    } else {
      parts.push(`Non-alcoholic beverage scaled to ${guests} guests`);
    }
  } else if (item.slot === 'centerpiece' || item.slot === 'lighting' || item.slot === 'backdrop') {
    parts.push(`Sets the ${brief.theme.toLowerCase()} tone`);
  } else if (item.id === 'fv-cards-place') {
    parts.push(`Name & place cards for ${guests} guests`);
  } else if (item.slot === 'favor') {
    parts.push(`Take-home token (${quantity * item.servingsPerPack} count)`);
  } else if (item.slot === 'cleanup') {
    parts.push(`Easy cleanup pack for ${brief.theme.toLowerCase()}`);
  } else {
    parts.push(`Included for smooth ${brief.theme.toLowerCase()} hosting`);
  }
  return parts[0];
}

export function buildPartyPlan(
  brief: PartyBrief,
  options?: {
    preferredTier?: 'low' | 'mid' | 'high';
    excludedIds?: string[];
    swapOverrides?: Record<string, string>;
    manualSlots?: CatalogItem['slot'][];
  }
): PartyPlan {
  const excludedIds = options?.excludedIds ?? [];
  const swapOverrides = options?.swapOverrides ?? {};

  const perGuestBudget = brief.budget / Math.max(1, brief.guests);
  const autoTier: 'low' | 'mid' | 'high' =
    options?.preferredTier ?? (perGuestBudget < 10 ? 'low' : perGuestBudget > 19 ? 'high' : 'mid');

  let activeSlots = [...(THEME_SLOTS[brief.theme] ?? THEME_SLOTS[DEFAULT_BRIEF.theme])];
  if (options?.manualSlots) {
    for (const s of options.manualSlots) {
      if (!activeSlots.includes(s)) activeSlots.push(s);
    }
  }

  if (!brief.includeFavors) {
    activeSlots = activeSlots.filter((s) => s !== 'favor');
  }
  if (!brief.includeDecor) {
    activeSlots = activeSlots.filter((s) => s !== 'backdrop' && s !== 'centerpiece');
  }

  const adjustmentsMade: string[] = [];
  const plannedMap = new Map<CatalogItem['slot'], CatalogItem>();

  for (const slot of activeSlots) {
    const picked = pickBestForSlot(slot, brief, autoTier, excludedIds, swapOverrides);
    if (picked) {
      plannedMap.set(slot, picked);
    }
  }

  const computeTotal = () => {
    let total = 0;
    plannedMap.forEach((item) => {
      total += item.price * getScaleQuantity(item, brief.guests);
    });
    return total;
  };

  // Automatic budget protection: step down non-locked slots to cheaper alternatives first
  if (computeTotal() > brief.budget) {
    const sortableSlots = Array.from(plannedMap.entries())
      .filter(([slot]) => !swapOverrides[slot])
      .sort(([, a], [, b]) => b.price - a.price);

    for (const [slot, current] of sortableSlots) {
      if (computeTotal() <= brief.budget) break;
      const cheaper = CATALOG.filter(
        (candidate) =>
          candidate.slot === slot &&
          candidate.id !== current.id &&
          !excludedIds.includes(candidate.id) &&
          candidate.price < current.price
      ).sort((a, b) => scoreCandidate(b, brief, 'low') - scoreCandidate(a, brief, 'low'))[0];

      if (cheaper) {
        const currentQty = getScaleQuantity(current, brief.guests);
        const cheaperQty = getScaleQuantity(cheaper, brief.guests);
        if (cheaper.price * cheaperQty < current.price * currentQty) {
          plannedMap.set(slot, cheaper);
          adjustmentsMade.push(`Swapped ${current.name} for ${cheaper.name} to stay closer to budget.`);
        }
      }
    }
  }

  // If still over budget, trim optional extras (favors, activity, backdrop, barware, serving, snackFood)
  const optionalOrder: CatalogItem['slot'][] = ['favor', 'activity', 'backdrop', 'barware', 'serving', 'snackFood'];
  for (const optSlot of optionalOrder) {
    if (computeTotal() <= brief.budget) break;
    if (plannedMap.has(optSlot) && !options?.manualSlots?.includes(optSlot) && !swapOverrides[optSlot]) {
      const removed = plannedMap.get(optSlot)!;
      plannedMap.delete(optSlot);
      adjustmentsMade.push(`Trimmed optional ${removed.name} to reduce total spend.`);
    }
  }

  const items: PlannedItem[] = [];
  plannedMap.forEach((item, slot) => {
    const quantity = getScaleQuantity(item, brief.guests);
    items.push({
      item,
      quantity,
      reason: buildReason(item, quantity, brief.guests, brief),
      slotLabel: SLOT_LABELS[slot],
      coverageCount: quantity * item.servingsPerPack,
    });
  });

  const totalCost = items.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);
  const perGuestCost = totalCost / Math.max(1, brief.guests);
  const budgetDelta = brief.budget - totalCost;

  const summaryNote =
    budgetDelta >= 0
      ? `Balanced for ${brief.guests} guests with ${formatCurrency(budgetDelta)} remaining in your ${formatCurrency(brief.budget)} budget.`
      : `Current selection is ${formatCurrency(Math.abs(budgetDelta))} above your ${formatCurrency(brief.budget)} ceiling. Try lowering guest count or swapping to essential packs.`;

  return {
    brief,
    items,
    totalCost,
    perGuestCost,
    budgetDelta,
    summaryNote,
    adjustmentsMade,
  };
}

export function findSwapOptions(item: CatalogItem): CatalogItem[] {
  const sameSlot = CATALOG.filter((c) => c.slot === item.slot && c.id !== item.id);
  if (sameSlot.length > 0) {
    return sameSlot.sort((a, b) => a.price - b.price);
  }
  return item.altItemIds.map((id) => CATALOG_BY_ID[id]).filter(Boolean);
}

export interface AgentTurnResult {
  reply: string;
  highlights: string[];
  updatedBrief: PartyBrief;
  preferredTier?: 'low' | 'mid' | 'high';
  manualSlots: CatalogItem['slot'][];
  excludedIds: string[];
  swapOverrides: Record<string, string>;
  plan: PartyPlan;
}

export function processAgentTurn(
  rawInput: string,
  state: {
    brief: PartyBrief;
    preferredTier?: 'low' | 'mid' | 'high';
    manualSlots: CatalogItem['slot'][];
    excludedIds: string[];
    swapOverrides: Record<string, string>;
  }
): AgentTurnResult {
  const text = rawInput.trim();
  const lower = text.toLowerCase();

  let updatedBrief: PartyBrief = {
    ...state.brief,
    requiredTags: [...state.brief.requiredTags],
  };
  let preferredTier = state.preferredTier;
  let manualSlots = [...state.manualSlots];
  let excludedIds = [...state.excludedIds];
  let swapOverrides = { ...state.swapOverrides };
  const highlights: string[] = [];

  // 1. Detect relative guest count changes ("double the guests", "add 6 more guests")
  const addGuestsMatch = lower.match(/(?:add|\+)\s*(\d{1,3})\s*(?:more\s*)?(?:guests?|people|friends)?/);
  const removeGuestsMatch = lower.match(/(?:remove|drop|cut|minus)\s*(\d{1,3})\s*(?:guests?|people|friends)/);
  const absGuestsMatch = lower.match(/(\d{1,3})\s*(?:guests?|people|friends|folks|adults|kids|person)/);
  const forNumberMatch = lower.match(/\bfor\s+(\d{1,3})\b/);

  if (lower.includes('double')) {
    updatedBrief.guests = Math.min(120, updatedBrief.guests * 2);
    highlights.push(`Doubled guest count to ${updatedBrief.guests}`);
  } else if (addGuestsMatch) {
    const delta = parseInt(addGuestsMatch[1], 10);
    if (delta > 0) {
      updatedBrief.guests = Math.min(120, updatedBrief.guests + delta);
      highlights.push(`Increased guests to ${updatedBrief.guests}`);
    }
  } else if (removeGuestsMatch) {
    const delta = parseInt(removeGuestsMatch[1], 10);
    if (delta > 0) {
      updatedBrief.guests = Math.max(4, updatedBrief.guests - delta);
      highlights.push(`Reduced guests to ${updatedBrief.guests}`);
    }
  } else if (absGuestsMatch) {
    updatedBrief.guests = Math.max(2, Math.min(120, parseInt(absGuestsMatch[1], 10)));
    highlights.push(`Set guest count to ${updatedBrief.guests}`);
  } else if (forNumberMatch) {
    updatedBrief.guests = Math.max(2, Math.min(120, parseInt(forNumberMatch[1], 10)));
    highlights.push(`Set guest count to ${updatedBrief.guests}`);
  }

  // 2. Detect budget changes ("under $200", "budget 150", "$180")
  const budgetMatch =
    lower.match(/(?:under|budget|max|around|below|limit|cut budget to|set budget to)\s*\$?\s*(\d{2,4})/) ??
    lower.match(/\$\s*(\d{2,4})/);
  if (budgetMatch) {
    const parsedBudget = parseInt(budgetMatch[1], 10);
    if (parsedBudget >= 30 && parsedBudget <= 5000) {
      updatedBrief.budget = parsedBudget;
      highlights.push(`Budget ceiling set to ${formatCurrency(parsedBudget)}`);
    }
  }

  // 3. Detect theme changes
  const themeMatchers: [PartyTheme, string[]][] = [
    [PartyTheme.WeddingReception, ['wedding', 'reception', 'newlywed', 'nuptials']],
    [PartyTheme.GardenBrunch, ['brunch', 'garden', 'patio', 'outdoor', 'morning', 'picnic']],
    [PartyTheme.CocktailNight, ['cocktail', 'rooftop', 'soiree', 'soirée', 'happy hour', 'drinks party', 'mixer']],
    [PartyTheme.DinnerParty, ['dinner', 'candlelit', 'supper', 'seated', 'tasting']],
    [PartyTheme.BirthdayBash, ['birthday', 'bday', 'bash', 'milestone', 'party for my']],
    [PartyTheme.MovieNight, ['movie', 'film', 'cinema', 'watch party', 'game night', 'cozy']],
    [PartyTheme.Shower, ['shower', 'bridal', 'baby', 'tea party', 'high tea']],
    [PartyTheme.Corporate, ['corporate', 'team event', 'office', 'company', 'offsite', 'work party', 'meeting']],
  ];

  for (const [theme, keywords] of themeMatchers) {
    if (keywords.some((kw) => lower.includes(kw))) {
      if (updatedBrief.theme !== theme) {
        updatedBrief.theme = theme;
        updatedBrief.title = THEME_TITLE_MAP[theme] ?? theme;
        // Reset previous slot overrides when pivoting themes
        swapOverrides = {};
        manualSlots = [];
        highlights.push(`Switched style to ${theme}`);
      }
      break;
    }
  }

  // Detect visual vibe requests
  if (lower.includes('superhero') || lower.includes('comic') || lower.includes('hero party')) {
    updatedBrief.vibe = PartyVibe.Superhero;
    highlights.push('Set visual vibe to Superhero');
  } else if (
    lower.includes('professional') ||
    lower.includes('polished') ||
    lower.includes('business') ||
    lower.includes('executive')
  ) {
    updatedBrief.vibe = PartyVibe.Professional;
    highlights.push('Set visual vibe to Professional');
  } else if (
    lower.includes('garden/outdoor') ||
    lower.includes('garden outdoor') ||
    lower.includes('garden theme') ||
    (lower.includes('outdoor') && !lower.includes('brunch'))
  ) {
    updatedBrief.vibe = PartyVibe.GardenOutdoor;
    highlights.push('Set visual vibe to Garden/Outdoor');
  }

  // 4. Dietary / material flags
  const toggleTag = (tag: DietaryTag, on: boolean, label: string) => {
    const has = updatedBrief.requiredTags.includes(tag);
    if (on && !has) {
      updatedBrief.requiredTags.push(tag);
      highlights.push(`Added ${label} filter`);
    } else if (!on && has) {
      updatedBrief.requiredTags = updatedBrief.requiredTags.filter((t) => t !== tag);
      highlights.push(`Removed ${label} filter`);
    }
  };

  if (lower.includes('vegan') || lower.includes('plant-based') || lower.includes('dairy-free')) {
    toggleTag('vegan', true, 'vegan');
  }
  if (lower.includes('gluten-free') || lower.includes('gluten free') || lower.includes('gf ')) {
    toggleTag('gluten-free', true, 'gluten-free');
  }
  if (lower.includes('non-alcoholic') || lower.includes('zero-proof') || lower.includes('no alcohol') || lower.includes('mocktail')) {
    updatedBrief.includeAlcoholFreeOnly = true;
    toggleTag('non-alcoholic', true, 'non-alcoholic');
  }
  if (lower.includes('eco') || lower.includes('sustainable') || lower.includes('compostable') || lower.includes('plastic-free')) {
    updatedBrief.preferEco = true;
    toggleTag('eco-friendly', true, 'eco-friendly');
  }
  if (lower.includes('reusable') || lower.includes('linen') || lower.includes('stoneware') || lower.includes('ceramic')) {
    toggleTag('reusable', true, 'reusable');
    if (lower.includes('linen')) {
      swapOverrides['napkins'] = 'tw-napkins-cotton';
      swapOverrides['centerpiece'] = 'dc-runner-linen';
      highlights.push('Selected washed linen table accents');
    }
    if (lower.includes('stoneware')) {
      swapOverrides['plates'] = 'tw-plates-stone';
      highlights.push('Selected speckled stoneware plates');
    }
  }

  // 5. Tier / price intent
  if (
    lower.includes('cheaper') ||
    lower.includes('budget-friendly') ||
    lower.includes('save money') ||
    lower.includes('trim') ||
    lower.includes('lower cost') ||
    lower.includes('affordable') ||
    lower.includes('less expensive')
  ) {
    preferredTier = 'low';
    swapOverrides = {};
    highlights.push('Prioritized essential value packs');
  } else if (
    lower.includes('upgrade') ||
    lower.includes('luxe') ||
    lower.includes('luxury') ||
    lower.includes('fancy') ||
    lower.includes('elevate') ||
    lower.includes('glam') ||
    lower.includes('upscale')
  ) {
    preferredTier = 'high';
    swapOverrides = {};
    highlights.push('Upgraded to signature & luxe items');
  }

  // 6. Specific add/remove requests
  if (lower.includes('no favors') || lower.includes('remove favors') || lower.includes('skip favors') || lower.includes('without favors')) {
    updatedBrief.includeFavors = false;
    highlights.push('Removed guest favors');
  } else if (lower.includes('add favors') || lower.includes('with favors') || lower.includes('include favors')) {
    updatedBrief.includeFavors = true;
    if (!manualSlots.includes('favor')) manualSlots.push('favor');
    highlights.push('Added guest favors');
  }

  if (lower.includes('no decor') || lower.includes('skip decor') || lower.includes('remove decor')) {
    updatedBrief.includeDecor = false;
    highlights.push('Removed decorative items');
  }

  if (lower.includes('candle') || lower.includes('lights') || lower.includes('lighting')) {
    if (!manualSlots.includes('lighting')) manualSlots.push('lighting');
    if (lower.includes('candle')) {
      swapOverrides['lighting'] = 'dc-candles-taper';
      highlights.push('Added beeswax taper candles');
    } else {
      swapOverrides['lighting'] = 'dc-lights-string';
      highlights.push('Added warm globe string lights');
    }
  }

  if (lower.includes('balloon')) {
    if (!manualSlots.includes('backdrop')) manualSlots.push('backdrop');
    swapOverrides['backdrop'] = 'dc-balloons-arch';
    highlights.push('Added neutral balloon arch kit');
  }

  if (lower.includes('disco')) {
    if (!manualSlots.includes('backdrop')) manualSlots.push('backdrop');
    swapOverrides['backdrop'] = 'dc-disco-mini';
    highlights.push('Added mirrored tabletop disco sphere');
  }

  if (lower.includes('popcorn')) {
    if (!manualSlots.includes('snackFood')) manualSlots.push('snackFood');
    swapOverrides['snackFood'] = 'fd-popcorn-bar';
    highlights.push('Added gourmet popcorn bar kit');
  }

  if (lower.includes('macaron')) {
    if (!manualSlots.includes('dessert')) manualSlots.push('dessert');
    swapOverrides['dessert'] = 'fd-macarons-gf';
    highlights.push('Added gluten-free macarons');
  }

  if (lower.includes('coffee') || lower.includes('cold brew')) {
    swapOverrides['beverage'] = 'dr-coldbrew-carafe';
    highlights.push('Switched beverage focus to cold brew');
  }

  if (lower.includes('reset')) {
    updatedBrief = { ...DEFAULT_BRIEF, requiredTags: [...DEFAULT_BRIEF.requiredTags] };
    preferredTier = undefined;
    manualSlots = [];
    excludedIds = [];
    swapOverrides = {};
    highlights.push('Reset plan to default garden brunch');
  }

  const plan = buildPartyPlan(updatedBrief, {
    preferredTier,
    excludedIds,
    swapOverrides,
    manualSlots,
  });

  const deltaText =
    plan.budgetDelta >= 0
      ? `${formatCurrency(plan.budgetDelta)} under budget`
      : `${formatCurrency(Math.abs(plan.budgetDelta))} over your ${formatCurrency(updatedBrief.budget)} target`;

  let reply = `Updated your ${updatedBrief.theme.toLowerCase()} plan for ${updatedBrief.guests} guests: ${plan.items.length} curated items totaling ${formatCurrency(plan.totalCost)} (${formatCurrency(plan.perGuestCost)} per guest, ${deltaText}).`;

  if (highlights.length === 0) {
    reply = `Refreshed your ${updatedBrief.theme.toLowerCase()} plan using the built-in catalog (${plan.items.length} items, ${formatCurrency(plan.totalCost)} total, ${deltaText}). You can mention a guest count, budget cap, dietary need, or say "make it cheaper" or "upgrade the look."`;
  } else if (plan.adjustmentsMade.length > 0) {
    reply += ` I automatically trimmed ${plan.adjustmentsMade.length} selection${plan.adjustmentsMade.length === 1 ? '' : 's'} to keep costs closer to your cap.`;
  }

  return {
    reply,
    highlights: [...highlights, ...plan.adjustmentsMade.slice(0, 2)],
    updatedBrief,
    preferredTier,
    manualSlots,
    excludedIds,
    swapOverrides,
    plan,
  };
}

export function getMissingEssentials(cartItems: CartItem[], theme: PartyTheme): CatalogItem[] {
  const presentSlots = new Set(
    cartItems
      .map((entry) => CATALOG_BY_ID[entry.itemId]?.slot)
      .filter((s): s is CatalogItem['slot'] => Boolean(s))
  );

  const essentialSlots: CatalogItem['slot'][] = ['napkins', 'cups', 'mainFood', 'beverage', 'cleanup'];
  const missing: CatalogItem[] = [];

  for (const slot of essentialSlots) {
    if (!presentSlots.has(slot)) {
      const candidate = CATALOG.filter((item) => item.slot === slot).sort((a, b) => {
        const aMatch = a.themes.includes(theme) ? 1 : 0;
        const bMatch = b.themes.includes(theme) ? 1 : 0;
        if (bMatch !== aMatch) return bMatch - aMatch;
        return a.price - b.price;
      })[0];
      if (candidate) missing.push(candidate);
    }
  }
  return missing;
}

export function generateChecklist(
  items: { item: CatalogItem; quantity: number }[],
  brief: PartyBrief,
  existingDoneIds: Record<string, boolean>
): ChecklistTask[] {
  const tasks: ChecklistTask[] = [
    {
      id: 'base-headcount',
      phase: '1 Week Before',
      label: `Confirm final RSVPs (currently scaled for ${brief.guests} guests)`,
      done: Boolean(existingDoneIds['base-headcount']),
    },
    {
      id: 'base-music',
      phase: '2 Days Before',
      label: `Queue a 3-hour ${brief.theme.toLowerCase()} playlist and charge speakers`,
      done: Boolean(existingDoneIds['base-music']),
    },
  ];

  const hasDrinks = items.some((i) => i.item.category === 'Drinks');
  const hasFood = items.some((i) => i.item.category === 'Food');
  const hasIce = items.some((i) => i.item.slot === 'barware' || i.item.id === 'es-chiller-tub');
  const hasCandles = items.some((i) => i.item.id === 'dc-candles-taper');
  const hasLights = items.some((i) => i.item.id === 'dc-lights-string');
  const hasCleanup = items.some((i) => i.item.slot === 'cleanup');

  items.forEach(({ item }) => {
    const taskId = `item-${item.id}`;
    const phase: ChecklistTask['phase'] =
      item.category === 'Decor' || item.slot === 'serving'
        ? '2 Days Before'
        : item.category === 'Food' || item.category === 'Drinks'
        ? 'Morning Of'
        : 'Final Hour';

    tasks.push({
      id: taskId,
      phase,
      label: item.prepNote,
      sourceItem: item.name,
      done: Boolean(existingDoneIds[taskId]),
    });
  });

  if (hasDrinks && !hasIce) {
    tasks.push({
      id: 'extra-ice',
      phase: 'Morning Of',
      label: 'Pick up 2 bags of cubed ice and clear fridge shelf space for drinks',
      done: Boolean(existingDoneIds['extra-ice']),
    });
  }

  if (hasFood) {
    tasks.push({
      id: 'extra-allergens',
      phase: 'Final Hour',
      label: 'Set out small allergen/ingredient notes beside grazing dishes',
      done: Boolean(existingDoneIds['extra-allergens']),
    });
  }

  if (hasCandles) {
    tasks.push({
      id: 'extra-lighter',
      phase: 'Final Hour',
      label: 'Place a long reach lighter near the dining table for taper candles',
      done: Boolean(existingDoneIds['extra-lighter']),
    });
  }

  if (hasLights && !tasks.some((t) => t.id === 'item-dc-lights-string')) {
    tasks.push({
      id: 'extra-cords',
      phase: '2 Days Before',
      label: 'Check extension cords for ambient lighting',
      done: Boolean(existingDoneIds['extra-cords']),
    });
  }

  if (!hasCleanup) {
    tasks.push({
      id: 'extra-bins',
      phase: 'Final Hour',
      label: 'Line trash and recycling bins before the first guest arrives',
      done: Boolean(existingDoneIds['extra-bins']),
    });
  }

  return tasks;
}

export interface CategorySpend {
  category: ProductCategory;
  amount: number;
  count: number;
  sharePct: number;
}

export function computeCategoryBreakdown(
  items: { item: CatalogItem; quantity: number }[],
  customItems: { category: ProductCategory; price: number; quantity: number }[] = []
): CategorySpend[] {
  const totals = new Map<ProductCategory, { amount: number; count: number }>();
  let grandTotal = 0;

  for (const entry of items) {
    const line = entry.item.price * entry.quantity;
    grandTotal += line;
    const prev = totals.get(entry.item.category) ?? { amount: 0, count: 0 };
    totals.set(entry.item.category, {
      amount: prev.amount + line,
      count: prev.count + entry.quantity,
    });
  }

  for (const custom of customItems) {
    const line = custom.price * custom.quantity;
    grandTotal += line;
    const prev = totals.get(custom.category) ?? { amount: 0, count: 0 };
    totals.set(custom.category, {
      amount: prev.amount + line,
      count: prev.count + custom.quantity,
    });
  }

  return Array.from(totals.entries())
    .map(([category, data]) => ({
      category,
      amount: data.amount,
      count: data.count,
      sharePct: grandTotal > 0 ? Math.round((data.amount / grandTotal) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function exportShoppingListCsv(
  items: { item: CatalogItem; quantity: number }[],
  customItems: { name: string; category: ProductCategory; unitSize: string; quantity: number; price: number }[] = []
): string {
  const header = ['Item', 'Category', 'Brand', 'Pack Size', 'Quantity', 'Unit Price', 'Line Total'];
  const rows = items.map(({ item, quantity }) => [
    `"${item.name.replace(/"/g, '""')}"`,
    item.category,
    `"${item.brand.replace(/"/g, '""')}"`,
    `"${item.unitSize}"`,
    String(quantity),
    item.price.toFixed(2),
    (item.price * quantity).toFixed(2),
  ]);
  const customRows = customItems.map((c) => [
    `"${c.name.replace(/"/g, '""')}"`,
    c.category,
    '"Custom"',
    `"${c.unitSize.replace(/"/g, '""')}"`,
    String(c.quantity),
    c.price.toFixed(2),
    (c.price * c.quantity).toFixed(2),
  ]);
  return [header.join(','), ...rows.map((r) => r.join(',')), ...customRows.map((r) => r.join(','))].join('\n');
}
