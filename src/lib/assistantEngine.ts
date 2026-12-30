import { CATALOG, CATALOG_BY_ID } from '../data/catalog';
import {
  formatCurrency,
  getMissingEssentials,
  processAgentTurn,
  AgentTurnResult,
} from './plannerAgent';
import {
  ActiveView,
  CartItem,
  CatalogItem,
  DietaryTag,
  PartyBrief,
  PlannerStage,
  ProductCategory,
} from '../types/party';

export interface AssistantAction {
  label: string;
  type: 'open_bag' | 'trim_bag' | 'go_planner' | 'go_review' | 'go_checkout' | 'go_catalog' | 'go_checklist';
}

export interface AssistantChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestedItems?: CatalogItem[];
  actions?: AssistantAction[];
}

export interface AssistantContext {
  brief: PartyBrief;
  preferredTier?: 'low' | 'mid' | 'high';
  manualSlots: CatalogItem['slot'][];
  excludedIds: string[];
  swapOverrides: Record<string, string>;
  cart: CartItem[];
  planTotal: number;
  planCount: number;
  activeView: ActiveView;
}

export interface AssistantResponse {
  text: string;
  suggestedItems?: CatalogItem[];
  actions?: AssistantAction[];
  planTurn?: AgentTurnResult;
}

export const ASSISTANT_QUICK_PROMPTS = [
  'Find vegan snacks',
  'Am I over budget?',
  'What am I missing?',
  'Delivery & pickup',
  'Make my plan cheaper',
];

function matchCatalogItems(query: string): CatalogItem[] {
  const lower = query.toLowerCase();

  // Extract optional price ceiling like "under $25"
  const priceCapMatch = lower.match(/(?:under|below|less than|max)\s*\$?\s*(\d{1,3})/);
  const maxPrice = priceCapMatch ? parseInt(priceCapMatch[1], 10) : Infinity;

  const tagFilters: DietaryTag[] = [];
  if (lower.includes('vegan') || lower.includes('plant-based')) tagFilters.push('vegan');
  if (lower.includes('gluten-free') || lower.includes('gluten free')) tagFilters.push('gluten-free');
  if (lower.includes('non-alcoholic') || lower.includes('zero-proof') || lower.includes('mocktail')) {
    tagFilters.push('non-alcoholic');
  }
  if (lower.includes('eco') || lower.includes('compostable') || lower.includes('sustainable')) {
    tagFilters.push('eco-friendly');
  }
  if (lower.includes('reusable') || lower.includes('washable')) tagFilters.push('reusable');
  if (lower.includes('disposable')) tagFilters.push('disposable');

  const categoryMap: [ProductCategory, string[]][] = [
    [ProductCategory.Tableware, ['plate', 'napkin', 'cup', 'glass', 'coupe', 'cutlery', 'flatware', 'tableware', 'fork']],
    [ProductCategory.Decor, ['decor', 'candle', 'light', 'garland', 'balloon', 'runner', 'vase', 'disco', 'backdrop', 'taper']],
    [ProductCategory.Food, ['food', 'snack', 'grazing', 'charcuterie', 'cracker', 'macaron', 'tart', 'dessert', 'popcorn', 'mezze', 'sweet']],
    [ProductCategory.Drinks, ['drink', 'beverage', 'spritz', 'soda', 'coffee', 'cold brew', 'garnish', 'ice bucket', 'barware']],
    [ProductCategory.Favors, ['favor', 'gift', 'seed', 'votive', 'olive oil', 'trivia', 'card', 'guestbook', 'activity', 'game']],
    [ProductCategory.Essentials, ['essential', 'tray', 'platter', 'cake stand', 'chiller', 'tub', 'trash', 'liner', 'cleanup']],
  ];

  let targetCategory: ProductCategory | null = null;
  for (const [cat, words] of categoryMap) {
    if (words.some((w) => lower.includes(w))) {
      targetCategory = cat;
      break;
    }
  }

  const keywordTerms = lower
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (t) =>
        t.length > 2 &&
        ![
          'show',
          'find',
          'search',
          'need',
          'want',
          'what',
          'have',
          'your',
          'some',
          'with',
          'for',
          'the',
          'and',
          'under',
          'less',
          'than',
          'below',
          'options',
          'items',
          'products',
          'supplies',
          'party',
          'suggest',
          'recommend',
          'give',
          'looking',
        ].includes(t)
    );

  const scored = CATALOG.filter((item) => item.price <= maxPrice)
    .filter((item) => tagFilters.every((tag) => item.tags.includes(tag)))
    .filter((item) => (!targetCategory ? true : item.category === targetCategory))
    .map((item) => {
      const hay = `${item.name} ${item.description} ${item.category} ${item.colorway} ${item.tags.join(' ')} ${item.slot}`.toLowerCase();
      let score = 0;
      for (const term of keywordTerms) {
        if (hay.includes(term)) score += 3;
      }
      if (targetCategory && item.category === targetCategory) score += 2;
      if (tagFilters.length > 0 && tagFilters.every((t) => item.tags.includes(t))) score += 2;
      return { item, score };
    })
    .filter((entry) => entry.score > 0 || tagFilters.length > 0 || targetCategory !== null || maxPrice < Infinity)
    .sort((a, b) => b.score - a.score || a.item.price - b.item.price);

  return scored.slice(0, 4).map((s) => s.item);
}

export function replyAsShoppingAssistant(
  rawInput: string,
  ctx: AssistantContext
): AssistantResponse {
  const text = rawInput.trim();
  const lower = text.toLowerCase();

  const cartResolved = ctx.cart
    .map((c) => {
      const item = CATALOG_BY_ID[c.itemId];
      return item ? { item, quantity: c.quantity } : null;
    })
    .filter((x): x is { item: CatalogItem; quantity: number } => Boolean(x));

  const cartSubtotal = cartResolved.reduce((sum, e) => sum + e.item.price * e.quantity, 0);
  const cartPackCount = cartResolved.reduce((sum, e) => sum + e.quantity, 0);

  // 1. Greetings
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|help|what can you do)\b/.test(lower) && text.length < 40) {
    return {
      text: `Hi! I'm Shopping Assistant, your built-in party planning helper. Ask me to find items (like "vegan snacks under $35"), check your budget, spot missing essentials, answer delivery questions, or update your plan (like "make it cheaper" or "add 6 more guests").`,
      actions: [
        { label: 'Review current list', type: 'go_review' },
        { label: 'Browse catalog', type: 'go_catalog' },
      ],
    };
  }

  // 2. Delivery / Shipping / Pickup / Policy FAQ
  if (
    lower.includes('delivery') ||
    lower.includes('shipping') ||
    lower.includes('pickup') ||
    lower.includes('curbside') ||
    lower.includes('return') ||
    lower.includes('refund') ||
    lower.includes('substitution') ||
    lower.includes('fee')
  ) {
    const remainingForFree = Math.max(0, 150 - Math.max(cartSubtotal, ctx.planTotal));
    return {
      text:
        remainingForFree === 0
          ? `Store pickup is always free, and local delivery is free on orders of $150 or more — your current plan qualifies for free delivery. You can note any substitution preferences right at checkout (Step 3). All orders here are stored locally as sample confirmations with no charges.`
          : `Store pickup is always free. Local delivery is $9 under $150 and free at $150+ (add ${formatCurrency(remainingForFree)} more to qualify). You can also add substitution instructions in Step 3 before finalizing your local order confirmation.`,
      actions: [{ label: 'Go to checkout', type: 'go_checkout' }],
    };
  }

  // 3. Export / Save / Checklist help
  if (lower.includes('csv') || lower.includes('export') || lower.includes('download') || lower.includes('checklist') || lower.includes('save plan')) {
    return {
      text: `You can download your scaled shopping list as a CSV file from either Step 3 (Refine & Checkout) or the Checklist view. Saving a plan stores a snapshot right inside your browser so you can compare budgets or themes later.`,
      actions: [{ label: 'Open checklist', type: 'go_checklist' }],
    };
  }

  // 4. Budget status check
  if (
    lower.includes('budget') &&
    (lower.includes('over') || lower.includes('left') || lower.includes('status') || lower.includes('am i') || lower.includes('how much') || lower.includes('under'))
  ) {
    const referenceTotal = cartResolved.length > 0 ? cartSubtotal : ctx.planTotal;
    const label = cartResolved.length > 0 ? 'shopping bag' : 'active party plan';
    const delta = ctx.brief.budget - referenceTotal;

    if (delta >= 0) {
      return {
        text: `Your ${label} is ${formatCurrency(referenceTotal)} against a ${formatCurrency(ctx.brief.budget)} target — you have ${formatCurrency(delta)} remaining (${formatCurrency(referenceTotal / Math.max(1, ctx.brief.guests))} per guest for ${ctx.brief.guests} guests).`,
        actions:
          cartResolved.length > 0
            ? [{ label: 'Open bag', type: 'open_bag' }]
            : [{ label: 'Review list', type: 'go_review' }],
      };
    }

    return {
      text: `Your ${label} is ${formatCurrency(referenceTotal)}, which is ${formatCurrency(Math.abs(delta))} over your ${formatCurrency(ctx.brief.budget)} target. I can swap higher-tier items for essential value packs to pull your total closer to budget.`,
      actions:
        cartResolved.length > 0
          ? [
              { label: 'Trim bag to fit budget', type: 'trim_bag' },
              { label: 'Open bag', type: 'open_bag' },
            ]
          : [{ label: 'Review list', type: 'go_review' }],
    };
  }

  // 5. Missing essentials check
  if (lower.includes('missing') || lower.includes('forgot') || lower.includes('forget') || lower.includes('anything else')) {
    const sourceCart =
      ctx.cart.length > 0
        ? ctx.cart
        : []; // if empty bag, suggest essentials for the theme
    const missing = getMissingEssentials(sourceCart, ctx.brief.theme);

    if (missing.length === 0) {
      return {
        text: `Your bag already covers the five hosting essentials (napkins, drinkware, main food, beverages, and cleanup). You can still check the Prep Checklist to make sure ice and lighting are set.`,
        actions: [{ label: 'Open checklist', type: 'go_checklist' }],
      };
    }

    return {
      text:
        ctx.cart.length > 0
          ? `Based on your current bag for a ${ctx.brief.theme.toLowerCase()}, you may still want ${missing.length} essential${missing.length === 1 ? '' : 's'}:`
          : `For a ${ctx.brief.theme.toLowerCase()}, your bag is currently empty. Here are the core essentials I recommend starting with:`,
      suggestedItems: missing.slice(0, 4),
      actions: [{ label: 'Review full plan', type: 'go_review' }],
    };
  }

  // 6. What's in my bag?
  if (lower.includes('my bag') || lower.includes('my cart') || (lower.includes('what') && lower.includes('bag'))) {
    if (cartResolved.length === 0) {
      return {
        text: `Your shopping bag is currently empty. You can add your entire ${ctx.brief.theme.toLowerCase()} plan (${ctx.planCount} items, ${formatCurrency(ctx.planTotal)}) in one click from Step 2 (Review List), or ask me to find specific items.`,
        actions: [{ label: 'Review plan', type: 'go_review' }],
      };
    }

    const preview = cartResolved
      .slice(0, 4)
      .map((e) => `${e.quantity} × ${e.item.name}`)
      .join(', ');

    return {
      text: `You have ${cartPackCount} pack${cartPackCount === 1 ? '' : 's'} in your bag totaling ${formatCurrency(cartSubtotal)}: ${preview}${cartResolved.length > 4 ? `, and ${cartResolved.length - 4} more.` : '.'}`,
      actions: [
        { label: 'Open bag', type: 'open_bag' },
        { label: 'Go to checkout', type: 'go_checkout' },
      ],
    };
  }

  // 7. Party planning / modification intent (delegate to deterministic plannerAgent)
  const isPlanningCommand =
    /\b(plan|cheaper|upgrade|luxe|double|more guests|less guests|remove favors|add favors|no favors|no decor|add candle|add balloon|add popcorn|add macaron|reset|set budget|cut budget|dinner party|cocktail|brunch|birthday|movie night|shower|corporate|team event|office|company|offsite|work party|professional|superhero|wedding|reception|outdoor|garden\/outdoor)\b/.test(
      lower
    ) ||
    (/\d{1,3}\s*(guests?|people|friends)/.test(lower) && !lower.includes('find')) ||
    (lower.includes('switch to') && (lower.includes('eco') || lower.includes('linen') || lower.includes('reusable')));

  if (isPlanningCommand) {
    const planTurn = processAgentTurn(text, {
      brief: ctx.brief,
      preferredTier: ctx.preferredTier,
      manualSlots: ctx.manualSlots,
      excludedIds: ctx.excludedIds,
      swapOverrides: ctx.swapOverrides,
    });

    return {
      text: planTurn.reply,
      planTurn,
      actions: [
        { label: 'Review updated list', type: 'go_review' },
        { label: 'Go to checkout', type: 'go_checkout' },
      ],
    };
  }

  // 8. Catalog product search
  const matches = matchCatalogItems(text);
  if (matches.length > 0) {
    return {
      text: `Here ${matches.length === 1 ? 'is a match' : `are ${matches.length} options`} from the built-in sample catalog:`,
      suggestedItems: matches,
      actions: [{ label: 'Browse full catalog', type: 'go_catalog' }],
    };
  }

  // 9. Helpful fallback
  return {
    text: `I didn't spot an exact match for "${text}" in the sample catalog. Try asking for a category (plates, candles, vegan snacks, mocktails, favors), checking "Am I over budget?", or updating your plan like "Dinner party for 12 under $180".`,
    actions: [
      { label: 'Browse catalog', type: 'go_catalog' },
      { label: 'Define event', type: 'go_planner' },
    ],
  };
}

export function actionToStage(action: AssistantAction['type']): PlannerStage | null {
  if (action === 'go_planner') return 'define';
  if (action === 'go_review') return 'review';
  if (action === 'go_checkout') return 'checkout';
  return null;
}
