import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Download,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  CATALOG,
  FOLLOWUP_SUGGESTIONS,
  HERO_IMAGE,
  QUICK_PROMPTS,
} from '../data/catalog';
import {
  computeCategoryBreakdown,
  exportShoppingListCsv,
  findSwapOptions,
  formatCurrency,
  getMissingEssentials,
} from '../lib/plannerAgent';
import {
  AgentMessage,
  CatalogItem,
  CustomListItem,
  DietaryTag,
  FulfillmentMethod,
  OrderRecord,
  PartyBrief,
  PartyPlan,
  PartyTheme,
  PartyVibe,
  PlannerStage,
  ProductCategory,
} from '../types/party';
import { ProductVisual } from './ProductVisual';

interface PlannerViewProps {
  plan: PartyPlan;
  stage: PlannerStage;
  onStageChange: (stage: PlannerStage) => void;
  messages: AgentMessage[];
  onSubmitPrompt: (text: string) => void;
  onGenerateFromBrief: (brief: PartyBrief) => void;
  onUpdateBrief: (patch: Partial<PartyBrief>) => void;
  onSwapItem: (slot: CatalogItem['slot'], nextItemId: string) => void;
  onOverrideQuantity: (itemId: string, nextQty: number) => void;
  onRemoveFromPlan: (itemId: string) => void;
  onUndoRemove?: () => void;
  lastRemovedLabel?: string | null;
  onAddCatalogItemToPlan: (itemId: string) => void;
  customItems: CustomListItem[];
  onAddCustomItem: (item: Omit<CustomListItem, 'id'>) => void;
  onUpdateCustomItem: (id: string, patch: Partial<CustomListItem>) => void;
  onRemoveCustomItem: (id: string) => void;
  onAutoAlignBudget: () => void;
  onAddMissingEssential: (itemId: string) => void;
  onAddPlanToBag: () => void;
  onSaveSnapshot: () => void;
  onResetPlan: () => void;
  onBrowseCatalog: () => void;
  onGoToChecklist: () => void;
  onFinalizePlanOrder: (details: {
    hostName: string;
    eventDate: string;
    fulfillment: FulfillmentMethod;
    notes: string;
  }) => OrderRecord;
  lastOrder: OrderRecord | null;
  onDismissOrder: () => void;
  quantityOverrides: Record<string, number>;
  planAddedFeedback: boolean;
  snapshotSavedFeedback: boolean;
}

const CONSTRAINT_TOGGLES: { tag: DietaryTag; label: string }[] = [
  { tag: 'vegan', label: 'Vegan food' },
  { tag: 'gluten-free', label: 'Gluten-free' },
  { tag: 'non-alcoholic', label: 'Non-alcoholic' },
  { tag: 'eco-friendly', label: 'Eco-friendly' },
  { tag: 'reusable', label: 'Reusable gear' },
];

const BUDGET_PRESETS = [120, 180, 220, 300, 420];

const STAGES: { id: PlannerStage; step: string; label: string }[] = [
  { id: 'define', step: '01.', label: 'Define Event' },
  { id: 'review', step: '02.', label: 'Review List' },
  { id: 'checkout', step: '03.', label: 'Refine & Checkout' },
];

export function PlannerView({
  plan,
  stage,
  onStageChange,
  messages,
  onSubmitPrompt,
  onGenerateFromBrief,
  onUpdateBrief,
  onSwapItem,
  onOverrideQuantity,
  onRemoveFromPlan,
  onUndoRemove,
  lastRemovedLabel,
  onAddCatalogItemToPlan,
  customItems,
  onAddCustomItem,
  onUpdateCustomItem,
  onRemoveCustomItem,
  onAutoAlignBudget,
  onAddMissingEssential,
  onAddPlanToBag,
  onSaveSnapshot,
  onResetPlan,
  onBrowseCatalog,
  onGoToChecklist,
  onFinalizePlanOrder,
  lastOrder,
  onDismissOrder,
  quantityOverrides,
  planAddedFeedback,
  snapshotSavedFeedback,
}: PlannerViewProps) {
  const [promptInput, setPromptInput] = useState('');
  const [swappingSlot, setSwappingSlot] = useState<CatalogItem['slot'] | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Add-item panel state for Stage 2
  const [addPanelOpen, setAddPanelOpen] = useState(false);
  const [addTab, setAddTab] = useState<'catalog' | 'custom'>('catalog');
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerCategory, setPickerCategory] = useState<'All' | ProductCategory>('All');
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<ProductCategory>(ProductCategory.Food);
  const [customPrice, setCustomPrice] = useState('18');
  const [customQty, setCustomQty] = useState('1');
  const [customUnit, setCustomUnit] = useState('Each');

  // Checkout form state
  const [hostName, setHostName] = useState('');
  const [eventDate, setEventDate] = useState('2027-01-16');
  const [fulfillment, setFulfillment] = useState<FulfillmentMethod>('delivery');
  const [checkoutNotes, setCheckoutNotes] = useState('');

  const workspaceRef = useRef<HTMLElement>(null);

  const scrollToWorkspace = () => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSendRefinement = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = promptInput.trim();
    if (!trimmed) return;
    onSubmitPrompt(trimmed);
    setPromptInput('');
  };

  const handleAddCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    const parsedPrice = parseFloat(customPrice);
    const parsedQty = parseInt(customQty, 10);
    if (!trimmed || Number.isNaN(parsedPrice) || parsedPrice < 0) return;
    onAddCustomItem({
      name: trimmed,
      category: customCategory,
      price: parsedPrice,
      quantity: Number.isNaN(parsedQty) || parsedQty < 1 ? 1 : parsedQty,
      unitSize: customUnit.trim() || 'Each',
    });
    setCustomName('');
    setCustomPrice('18');
    setCustomQty('1');
    setCustomUnit('Each');
  };

  const effectiveItems = plan.items.map((entry) => {
    const qty = quantityOverrides[entry.item.id] ?? entry.quantity;
    return {
      ...entry,
      effectiveQty: qty,
      lineTotal: qty * entry.item.price,
    };
  });

  const totalItemCount = effectiveItems.length + customItems.length;
  const catalogTotal = effectiveItems.reduce((sum, entry) => sum + entry.lineTotal, 0);
  const customTotal = customItems.reduce((sum, entry) => sum + entry.price * entry.quantity, 0);
  const effectiveTotal = catalogTotal + customTotal;
  const effectivePerGuest = effectiveTotal / Math.max(1, plan.brief.guests);
  const effectiveDelta = plan.brief.budget - effectiveTotal;
  const spendPct =
    plan.brief.budget > 0
      ? Math.min(100, Math.round((effectiveTotal / plan.brief.budget) * 100))
      : 0;

  const categoryBreakdown = computeCategoryBreakdown(
    effectiveItems.map((entry) => ({ item: entry.item, quantity: entry.effectiveQty })),
    customItems
  );

  const missingEssentials = getMissingEssentials(
    effectiveItems.map((entry) => ({ itemId: entry.item.id, quantity: entry.effectiveQty })),
    plan.brief.theme
  ).slice(0, 2);

  const pickerMatches = CATALOG.filter((item) => {
    if (pickerCategory !== 'All' && item.category !== pickerCategory) return false;
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return true;
    return `${item.name} ${item.brand} ${item.category} ${item.tags.join(' ')}`.toLowerCase().includes(q);
  }).slice(0, 12);

  const deliveryFee = fulfillment === 'delivery' && effectiveTotal < 150 ? 9 : 0;
  const finalTotal = effectiveTotal + deliveryFee;

  const toggleConstraintTag = (tag: DietaryTag) => {
    const exists = plan.brief.requiredTags.includes(tag);
    const nextTags = exists
      ? plan.brief.requiredTags.filter((t) => t !== tag)
      : [...plan.brief.requiredTags, tag];
    onUpdateBrief({
      requiredTags: nextTags,
      ...(tag === 'eco-friendly' ? { preferEco: !exists } : {}),
      ...(tag === 'non-alcoholic' ? { includeAlcoholFreeOnly: !exists } : {}),
    });
  };

  const handleDownloadCsv = () => {
    const csv = exportShoppingListCsv(
      effectiveItems.map((entry) => ({ item: entry.item, quantity: entry.effectiveQty })),
      customItems
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'shopping-agent-list.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFinalizePlanOrder({
      hostName: hostName.trim() || 'Host',
      eventDate,
      fulfillment,
      notes: checkoutNotes.trim() || plan.brief.specialRequests.trim(),
    });
  };

  return (
    <div className="space-y-10 pb-20">
      {/* Editorial Hero — balanced 2-column split */}
      <section className="max-w-[1200px] mx-auto px-6 pt-8 md:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <p className="text-xs font-medium text-slate-muted">
              Shopping Agent · Built-in sample catalog
            </p>
            <h1 className="font-display text-4xl md:text-5xl font-semibold tracking-tight text-ink leading-[1.08] text-balance">
              Plan your gathering in three quick steps.
            </h1>
            <p className="text-base text-slate-muted leading-relaxed max-w-[54ch]">
              Built for busy hosts. Define your event details, align every pack to your budget, refine constraints, and finalize pickup or delivery — with no API keys or external calls required.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  onStageChange('define');
                  scrollToWorkspace();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Define event</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={onBrowseCatalog}
                className="px-5 py-2.5 text-sm font-medium text-ink bg-surface border border-hairline hover:bg-mist rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Browse catalog
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[320px] rounded-xl overflow-hidden bg-mist border border-hairline">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE}
                  alt="Sunlit outdoor garden brunch table styled with ceramic plates, amber tumblers, and botanical drinks"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-pine-soft text-pine font-display text-2xl">
                  Shopping Agent
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 via-black/25 to-transparent flex items-end justify-between px-5 pb-4">
                <span className="text-sm font-medium text-white">
                  {plan.brief.theme} · {plan.brief.vibe}
                </span>
                <span className="text-xs text-white/90 tabular-nums">
                  {plan.brief.guests} guests · {formatCurrency(plan.brief.budget)} budget
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column summary strip directly below hero split */}
        <div className="mt-8 pt-6 pb-6 border-t border-b border-hairline grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <div className="space-y-1">
            <p className="text-xs text-slate-muted">Guest count</p>
            <p className="font-mono text-2xl font-medium text-ink tabular-nums">
              {plan.brief.guests}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-slate-muted">Estimated total</p>
            <p className="font-mono text-2xl font-medium text-ink tabular-nums">
              {formatCurrency(effectiveTotal)}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-slate-muted">Cost per guest</p>
            <p className="font-mono text-2xl font-medium text-ink tabular-nums">
              {formatCurrency(effectivePerGuest)}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-slate-muted">
              {effectiveDelta >= 0 ? 'Budget remaining' : 'Over budget target'}
            </p>
            <p
              className={`font-mono text-2xl font-medium tabular-nums ${
                effectiveDelta >= 0 ? 'text-pine' : 'text-amber-800'
              }`}
            >
              {effectiveDelta >= 0
                ? formatCurrency(effectiveDelta)
                : `-${formatCurrency(Math.abs(effectiveDelta))}`}
            </p>
          </div>
        </div>
      </section>

      {/* 3-Step Critical User Journey Workspace */}
      <section ref={workspaceRef} className="max-w-[1200px] mx-auto px-6 space-y-6 scroll-mt-20">
        {/* Clean horizontal segmented stepper */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-4">
          <div className="inline-flex items-center gap-1 p-1 bg-mist rounded-lg overflow-x-auto max-w-full">
            {STAGES.map((item) => {
              const isActive = stage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onStageChange(item.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-slate-muted hover:text-ink'
                  }`}
                >
                  <span className="font-mono text-xs mr-1.5 text-slate-muted">
                    {item.step}
                  </span>
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={onSaveSnapshot}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-muted hover:text-ink cursor-pointer whitespace-nowrap"
            >
              {snapshotSavedFeedback ? (
                <>
                  <Check className="w-3.5 h-3.5 text-pine" />
                  <span className="text-pine">Plan saved</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Save plan</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onResetPlan}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-muted hover:text-ink cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* STAGE 1: DEFINE EVENT */}
        {stage === 'define' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 bg-surface border border-hairline rounded-xl p-6 md:p-8 space-y-6">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Define your event
                </h2>
                <p className="text-sm text-slate-muted mt-1">
                  Tell us the occasion, style, guest count, budget, and any special requests so we can build a tailored shopping list.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="define-type" className="text-xs font-semibold text-ink">
                    Party type
                  </label>
                  <select
                    id="define-type"
                    value={plan.brief.theme}
                    onChange={(e) =>
                      onUpdateBrief({
                        theme: e.target.value as PartyTheme,
                        title: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                  >
                    {Object.values(PartyTheme).map((theme) => (
                      <option key={theme} value={theme}>
                        {theme}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="define-vibe" className="text-xs font-semibold text-ink">
                    Theme & look
                  </label>
                  <select
                    id="define-vibe"
                    value={plan.brief.vibe}
                    onChange={(e) => onUpdateBrief({ vibe: e.target.value as PartyVibe })}
                    className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                  >
                    {Object.values(PartyVibe).map((vibe) => (
                      <option key={vibe} value={vibe}>
                        {vibe}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="define-guests" className="text-xs font-semibold text-ink">
                    Guest count
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBrief({ guests: Math.max(2, plan.brief.guests - 2) })
                      }
                      aria-label="Decrease guests by 2"
                      className="p-2.5 border border-hairline rounded-md bg-canvas hover:bg-mist text-ink cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      id="define-guests"
                      type="number"
                      min={2}
                      max={120}
                      value={plan.brief.guests}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!Number.isNaN(v) && v >= 2 && v <= 120) {
                          onUpdateBrief({ guests: v });
                        }
                      }}
                      className="flex-1 text-center px-3 py-2 text-sm font-mono font-medium tabular-nums bg-canvas border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBrief({ guests: Math.min(120, plan.brief.guests + 2) })
                      }
                      aria-label="Increase guests by 2"
                      className="p-2.5 border border-hairline rounded-md bg-canvas hover:bg-mist text-ink cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="define-budget" className="text-xs font-semibold text-ink">
                    Total budget ($)
                  </label>
                  <input
                    id="define-budget"
                    type="number"
                    min={40}
                    max={5000}
                    step={10}
                    value={plan.brief.budget}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!Number.isNaN(v) && v >= 40) {
                        onUpdateBrief({ budget: v });
                      }
                    }}
                    className="w-full px-3.5 py-2 text-sm font-mono font-medium tabular-nums bg-canvas border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {BUDGET_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onUpdateBrief({ budget: preset })}
                        className={`px-2 py-0.5 text-[11px] font-mono tabular-nums rounded border cursor-pointer transition-colors ${
                          plan.brief.budget === preset
                            ? 'bg-pine text-white border-pine'
                            : 'bg-canvas text-slate-muted border-hairline hover:text-ink'
                        }`}
                      >
                        ${preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Constraints */}
              <div className="space-y-2.5 pt-2 border-t border-hairline">
                <p className="text-xs font-semibold text-ink">Dietary & hosting preferences</p>
                <div className="flex flex-wrap gap-2">
                  {CONSTRAINT_TOGGLES.map(({ tag, label }) => {
                    const active = plan.brief.requiredTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleConstraintTag(tag)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-pine text-white border-pine'
                            : 'bg-canvas text-ink border-hairline hover:bg-mist'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => onUpdateBrief({ includeFavors: !plan.brief.includeFavors })}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      plan.brief.includeFavors
                        ? 'bg-pine text-white border-pine'
                        : 'bg-canvas text-ink border-hairline hover:bg-mist'
                    }`}
                  >
                    Include favors
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateBrief({ includeDecor: !plan.brief.includeDecor })}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      plan.brief.includeDecor
                        ? 'bg-pine text-white border-pine'
                        : 'bg-canvas text-ink border-hairline hover:bg-mist'
                    }`}
                  >
                    Include decor
                  </button>
                </div>
              </div>

              {/* Special Requests */}
              <div className="space-y-1.5">
                <label htmlFor="define-notes" className="text-xs font-semibold text-ink">
                  Special requests
                </label>
                <textarea
                  id="define-notes"
                  rows={3}
                  value={plan.brief.specialRequests}
                  onChange={(e) => onUpdateBrief({ specialRequests: e.target.value })}
                  placeholder="e.g., Easy cleanup, candles on the table, include popcorn or macarons, zero-proof drinks only"
                  className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40 resize-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-hairline">
                <p className="text-xs text-slate-muted tabular-nums">
                  Current estimate: <span className="font-mono font-medium text-ink">{formatCurrency(effectiveTotal)}</span> for {plan.brief.guests} guests ({formatCurrency(effectivePerGuest)}/guest)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onGenerateFromBrief(plan.brief);
                    onStageChange('review');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Build shopping list</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Right: Instant Brief Presets + Live Preview */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-surface border border-hairline rounded-xl p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-ink">
                  Quick-start briefs
                </h3>
                <p className="text-xs text-slate-muted">
                  Short on time? Pick a common hosting scenario to populate the plan and jump straight to review.
                </p>
                <div className="divide-y divide-hairline border-t border-hairline">
                  {QUICK_PROMPTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        onSubmitPrompt(preset);
                        onStageChange('review');
                      }}
                      className="w-full py-3 flex items-center justify-between gap-3 text-left text-sm text-ink hover:text-pine transition-colors cursor-pointer"
                    >
                      <span>{preset}</span>
                      <ArrowRight className="w-4 h-4 text-slate-muted shrink-0" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-surface border border-hairline rounded-xl p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-ink">Preview snapshot</p>
                  <span className="text-xs font-mono text-slate-muted tabular-nums">
                    {effectiveItems.length} items
                  </span>
                </div>
                <div className="space-y-2">
                  {effectiveItems.slice(0, 5).map(({ item, effectiveQty, lineTotal }) => (
                    <div key={item.id} className="flex items-center justify-between text-xs">
                      <span className="text-ink truncate pr-3">
                        {effectiveQty} × {item.name}
                      </span>
                      <span className="font-mono text-slate-muted tabular-nums shrink-0">
                        {formatCurrency(lineTotal)}
                      </span>
                    </div>
                  ))}
                  {effectiveItems.length > 5 && (
                    <p className="text-xs text-slate-muted pt-1">
                      + {effectiveItems.length - 5} more scaled items ready to review
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onStageChange('review')}
                  className="text-xs font-medium text-pine hover:text-pine-dark underline underline-offset-4 cursor-pointer pt-1"
                >
                  Open full list review
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 2: REVIEW LIST & ALIGN BUDGET */}
        {stage === 'review' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Budget Alignment & Category Spend */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="bg-surface border border-hairline rounded-xl p-6 space-y-5">
                <div className="space-y-1">
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    Budget alignment
                  </h2>
                  <p className="text-xs text-slate-muted">
                    {plan.brief.theme} · {plan.brief.vibe} · {plan.brief.guests} guests
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
                      {formatCurrency(effectiveTotal)}
                    </span>
                    <span className="text-xs text-slate-muted tabular-nums">
                      of {formatCurrency(plan.brief.budget)} target
                    </span>
                  </div>
                  <div className="h-2 w-full bg-hairline rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        effectiveDelta >= 0 ? 'bg-pine' : 'bg-amber-700'
                      }`}
                      style={{ width: `${Math.min(100, spendPct)}%` }}
                    />
                  </div>
                  <p
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      effectiveDelta >= 0 ? 'text-pine' : 'text-amber-800'
                    }`}
                  >
                    {effectiveDelta < 0 && <AlertCircle className="w-3.5 h-3.5" strokeWidth={2} />}
                    <span className="tabular-nums">
                      {effectiveDelta >= 0
                        ? `${formatCurrency(effectiveDelta)} remaining (${spendPct}% allocated)`
                        : `${formatCurrency(Math.abs(effectiveDelta))} over target budget`}
                    </span>
                  </p>

                  {/* Live inline target budget adjuster */}
                  <div className="pt-2 flex items-center justify-between gap-2">
                    <label htmlFor="review-budget-input" className="text-xs text-slate-muted whitespace-nowrap">
                      Target budget
                    </label>
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateBrief({ budget: Math.max(40, plan.brief.budget - 20) })
                        }
                        aria-label="Decrease target budget by $20"
                        className="px-2 py-1 text-xs font-mono border border-hairline rounded bg-canvas hover:bg-mist cursor-pointer"
                      >
                        -20
                      </button>
                      <input
                        id="review-budget-input"
                        type="number"
                        min={40}
                        max={5000}
                        step={5}
                        value={plan.brief.budget}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          if (!Number.isNaN(v) && v >= 40) onUpdateBrief({ budget: v });
                        }}
                        className="w-20 text-center px-2 py-1 text-xs font-mono font-medium bg-canvas border border-hairline rounded tabular-nums focus:outline-none focus:ring-2 focus:ring-pine/40"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateBrief({ budget: Math.min(5000, plan.brief.budget + 20) })
                        }
                        aria-label="Increase target budget by $20"
                        className="px-2 py-1 text-xs font-mono border border-hairline rounded bg-canvas hover:bg-mist cursor-pointer"
                      >
                        +20
                      </button>
                    </div>
                  </div>
                </div>

                {effectiveDelta < 0 && (
                  <button
                    type="button"
                    onClick={onAutoAlignBudget}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-amber-800 hover:bg-amber-900 rounded-md transition-colors cursor-pointer"
                  >
                    <ArrowDownCircle className="w-4 h-4" strokeWidth={1.75} />
                    <span>Auto-align to {formatCurrency(plan.brief.budget)}</span>
                  </button>
                )}

                {/* Category Spend Breakdown */}
                <div className="pt-4 border-t border-hairline space-y-3">
                  <p className="text-xs font-semibold text-ink">Spend by category</p>
                  <div className="space-y-2.5">
                    {categoryBreakdown.map((cat) => (
                      <div key={cat.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-ink font-medium">{cat.category}</span>
                          <span className="font-mono text-slate-muted tabular-nums">
                            {formatCurrency(cat.amount)} · {cat.sharePct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-mist rounded-full overflow-hidden">
                          <div
                            className="h-full bg-pine/75"
                            style={{ width: `${Math.min(100, cat.sharePct)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-hairline flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onStageChange('checkout')}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer"
                  >
                    <span>Continue to refine & checkout</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onStageChange('define')}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-medium text-slate-muted hover:text-ink cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Edit event details</span>
                  </button>
                </div>
              </div>

              {missingEssentials.length > 0 && (
                <div className="bg-surface border border-hairline rounded-xl p-5 space-y-3">
                  <p className="text-xs font-semibold text-ink">
                    Recommended essentials not in your list
                  </p>
                  {missingEssentials.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2 border-t border-hairline first:border-t-0"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-ink truncate">{item.name}</p>
                        <p className="text-[11px] text-slate-muted tabular-nums">
                          {item.unitSize} · {formatCurrency(item.price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAddMissingEssential(item.id)}
                        className="text-xs font-medium text-pine hover:text-pine-dark shrink-0 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </aside>

            {/* Right: Itemized Shopping List */}
            <div className="lg:col-span-8 bg-surface border border-hairline rounded-xl overflow-hidden">
              <div className="p-6 border-b border-hairline space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-ink">
                      Curated shopping list
                    </h2>
                    <p className="text-sm text-slate-muted mt-0.5 tabular-nums">
                      {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'} · {formatCurrency(effectiveTotal)} total · {formatCurrency(effectivePerGuest)}/guest
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setAddPanelOpen((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                        addPanelOpen
                          ? 'bg-mist text-ink border-hairline'
                          : 'bg-pine text-white border-pine hover:bg-pine-dark'
                      }`}
                    >
                      {addPanelOpen ? (
                        <>
                          <X className="w-3.5 h-3.5" />
                          <span>Close picker</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add item</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onAddPlanToBag}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-ink bg-canvas border border-hairline hover:bg-mist rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {planAddedFeedback ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-pine" />
                          <span>Synced to bag</span>
                        </>
                      ) : (
                        <span>Sync to bag</span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Undo last removal bar */}
                {lastRemovedLabel && onUndoRemove && (
                  <div className="px-3.5 py-2 rounded-md bg-mist flex items-center justify-between gap-3 text-xs">
                    <span className="text-ink truncate">
                      Removed <strong>{lastRemovedLabel}</strong> · budget recalculated.
                    </span>
                    <button
                      type="button"
                      onClick={onUndoRemove}
                      className="inline-flex items-center gap-1 font-medium text-pine hover:text-pine-dark whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>Undo</span>
                    </button>
                  </div>
                )}

                {/* Inline Add Item Picker (Catalog or Custom) */}
                {addPanelOpen && (
                  <div className="p-4 rounded-lg bg-canvas border border-hairline space-y-4">
                    <div className="inline-flex items-center gap-1 p-1 bg-mist rounded-md">
                      <button
                        type="button"
                        onClick={() => setAddTab('catalog')}
                        className={`px-3 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                          addTab === 'catalog' ? 'bg-surface text-ink shadow-xs' : 'text-slate-muted hover:text-ink'
                        }`}
                      >
                        From catalog
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddTab('custom')}
                        className={`px-3 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                          addTab === 'custom' ? 'bg-surface text-ink shadow-xs' : 'text-slate-muted hover:text-ink'
                        }`}
                      >
                        Custom item
                      </button>
                    </div>

                    {addTab === 'catalog' ? (
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="search"
                              value={pickerSearch}
                              onChange={(e) => setPickerSearch(e.target.value)}
                              placeholder="Search plates, candles, vegan snacks..."
                              className="w-full pl-8 pr-3 py-2 text-xs bg-surface border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                            />
                          </div>
                          <select
                            aria-label="Filter category"
                            value={pickerCategory}
                            onChange={(e) => setPickerCategory(e.target.value as 'All' | ProductCategory)}
                            className="px-2.5 py-2 text-xs bg-surface border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                          >
                            <option value="All">All categories</option>
                            {Object.values(ProductCategory).map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[210px] overflow-y-auto pr-1">
                          {pickerMatches.map((item) => {
                            const inList = effectiveItems.some((e) => e.item.id === item.id);
                            return (
                              <div
                                key={item.id}
                                className="p-2.5 rounded-md bg-surface border border-hairline flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-ink truncate">{item.name}</p>
                                  <p className="text-[11px] text-slate-muted tabular-nums">
                                    {item.unitSize} · {formatCurrency(item.price)}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onAddCatalogItemToPlan(item.id)}
                                  className="px-2.5 py-1 text-[11px] font-medium text-pine border border-pine/30 bg-pine-soft/60 hover:bg-pine hover:text-white rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  {inList ? '+1 Qty' : 'Add'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleAddCustomSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                        <div className="sm:col-span-4 space-y-1">
                          <label htmlFor="custom-name" className="text-[11px] font-medium text-slate-muted">
                            Item name
                          </label>
                          <input
                            id="custom-name"
                            type="text"
                            required
                            value={customName}
                            onChange={(e) => setCustomName(e.target.value)}
                            placeholder="e.g., Bakery birthday cake"
                            className="w-full px-2.5 py-2 text-xs bg-surface border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                          />
                        </div>
                        <div className="sm:col-span-3 space-y-1">
                          <label htmlFor="custom-cat" className="text-[11px] font-medium text-slate-muted">
                            Category
                          </label>
                          <select
                            id="custom-cat"
                            value={customCategory}
                            onChange={(e) => setCustomCategory(e.target.value as ProductCategory)}
                            className="w-full px-2 py-2 text-xs bg-surface border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                          >
                            {Object.values(ProductCategory).map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2 space-y-1">
                          <label htmlFor="custom-price" className="text-[11px] font-medium text-slate-muted">
                            Price ($)
                          </label>
                          <input
                            id="custom-price"
                            type="number"
                            min={0}
                            step="0.5"
                            required
                            value={customPrice}
                            onChange={(e) => setCustomPrice(e.target.value)}
                            className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-surface border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                          />
                        </div>
                        <div className="sm:col-span-1 space-y-1">
                          <label htmlFor="custom-qty" className="text-[11px] font-medium text-slate-muted">
                            Qty
                          </label>
                          <input
                            id="custom-qty"
                            type="number"
                            min={1}
                            max={99}
                            required
                            value={customQty}
                            onChange={(e) => setCustomQty(e.target.value)}
                            className="w-full px-2 py-2 text-xs font-mono tabular-nums bg-surface border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <button
                            type="submit"
                            className="w-full py-2 px-3 text-xs font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Add item
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {totalItemCount === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <p className="text-sm font-medium text-ink">Your shopping list is empty</p>
                  <button
                    type="button"
                    onClick={onResetPlan}
                    className="text-sm font-medium text-pine underline underline-offset-4 cursor-pointer"
                  >
                    Rebuild default shopping list
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-hairline">
                  {effectiveItems.map(({ item, effectiveQty, lineTotal, reason, slotLabel }) => {
                    const isSwapping = swappingSlot === item.slot;
                    const alternatives = isSwapping ? findSwapOptions(item) : [];

                    return (
                      <div key={item.id} className="p-5 hover:bg-canvas/60 transition-colors">
                        <div className="flex gap-4">
                          <ProductVisual
                            item={item}
                            compact
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg shrink-0 border border-hairline/70"
                          />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-xs text-slate-muted">
                                  {slotLabel} · {item.brand}
                                </p>
                                <h3 className="text-sm sm:text-base font-semibold text-ink truncate mt-0.5">
                                  {item.name}
                                </h3>
                              </div>
                              <span className="font-mono text-sm sm:text-base font-medium text-ink tabular-nums shrink-0">
                                {formatCurrency(lineTotal)}
                              </span>
                            </div>

                            <p className="text-xs text-slate-muted mt-1 leading-relaxed">
                              {reason} · {formatCurrency(item.price)} per pack
                            </p>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="inline-flex items-center border border-hairline rounded-md bg-surface">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOverrideQuantity(item.id, Math.max(1, effectiveQty - 1))
                                    }
                                    aria-label={`Decrease ${item.name}`}
                                    className="p-1.5 text-slate-muted hover:text-ink cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <input
                                    type="number"
                                    min={1}
                                    max={99}
                                    aria-label={`Quantity for ${item.name}`}
                                    value={effectiveQty}
                                    onChange={(e) => {
                                      const v = parseInt(e.target.value, 10);
                                      if (!Number.isNaN(v) && v >= 1 && v <= 99) {
                                        onOverrideQuantity(item.id, v);
                                      }
                                    }}
                                    className="w-11 text-center font-mono text-xs font-medium text-ink tabular-nums bg-transparent focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => onOverrideQuantity(item.id, effectiveQty + 1)}
                                    aria-label={`Increase ${item.name}`}
                                    className="p-1.5 text-slate-muted hover:text-ink cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setSwappingSlot(isSwapping ? null : item.slot)
                                  }
                                  className="inline-flex items-center gap-1.5 text-xs font-medium text-pine hover:text-pine-dark cursor-pointer"
                                >
                                  <ArrowLeftRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                                  <span>{isSwapping ? 'Close swaps' : 'Swap'}</span>
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => onRemoveFromPlan(item.id)}
                                aria-label={`Remove ${item.name} from plan`}
                                className="inline-flex items-center gap-1 text-xs text-slate-muted hover:text-ink cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                                <span className="hidden sm:inline">Remove</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {isSwapping && (
                          <div className="mt-4 pt-3 border-t border-hairline space-y-2">
                            <p className="text-xs font-medium text-slate-muted">
                              Swap options for {slotLabel.toLowerCase()}
                            </p>
                            {alternatives.length === 0 ? (
                              <p className="text-xs text-slate-muted">
                                No direct swap available in this slot.
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {alternatives.map((alt) => {
                                  const priceDiff = alt.price - item.price;
                                  return (
                                    <button
                                      key={alt.id}
                                      type="button"
                                      onClick={() => {
                                        onSwapItem(item.slot, alt.id);
                                        setSwappingSlot(null);
                                      }}
                                      className="text-left p-3 rounded-lg border border-hairline bg-canvas hover:border-pine transition-colors cursor-pointer flex items-center justify-between gap-3"
                                    >
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-ink truncate">
                                          {alt.name}
                                        </p>
                                        <p className="text-[11px] text-slate-muted mt-0.5">
                                          {alt.unitSize} · {alt.tier}
                                        </p>
                                      </div>
                                      <div className="text-right shrink-0">
                                        <p className="font-mono text-xs font-medium text-ink tabular-nums">
                                          {formatCurrency(alt.price)}
                                        </p>
                                        <p
                                          className={`font-mono text-[11px] tabular-nums ${
                                            priceDiff < 0
                                              ? 'text-pine'
                                              : priceDiff > 0
                                              ? 'text-slate-muted'
                                              : 'text-slate-muted'
                                          }`}
                                        >
                                          {priceDiff < 0
                                            ? `-${formatCurrency(Math.abs(priceDiff))}`
                                            : priceDiff > 0
                                            ? `+${formatCurrency(priceDiff)}`
                                            : 'Same price'}
                                        </p>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {/* Custom off-catalog items */}
                  {customItems.map((custom) => (
                    <div key={custom.id} className="p-5 bg-canvas/35 hover:bg-canvas/70 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-xs text-slate-muted">
                            {custom.category} · Custom item
                          </p>
                          <h3 className="text-sm sm:text-base font-semibold text-ink truncate">
                            {custom.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            <div className="inline-flex items-center border border-hairline rounded-md bg-surface">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateCustomItem(custom.id, {
                                    quantity: Math.max(1, custom.quantity - 1),
                                  })
                                }
                                aria-label={`Decrease ${custom.name}`}
                                className="p-1.5 text-slate-muted hover:text-ink cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input
                                type="number"
                                min={1}
                                max={99}
                                aria-label={`Quantity for ${custom.name}`}
                                value={custom.quantity}
                                onChange={(e) => {
                                  const v = parseInt(e.target.value, 10);
                                  if (!Number.isNaN(v) && v >= 1 && v <= 99) {
                                    onUpdateCustomItem(custom.id, { quantity: v });
                                  }
                                }}
                                className="w-11 text-center font-mono text-xs font-medium text-ink tabular-nums bg-transparent focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateCustomItem(custom.id, { quantity: custom.quantity + 1 })
                                }
                                aria-label={`Increase ${custom.name}`}
                                className="p-1.5 text-slate-muted hover:text-ink cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <label className="inline-flex items-center gap-1 text-xs text-slate-muted">
                              <span>$</span>
                              <input
                                type="number"
                                min={0}
                                step="0.5"
                                aria-label={`Unit price for ${custom.name}`}
                                value={custom.price}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  if (!Number.isNaN(v) && v >= 0) {
                                    onUpdateCustomItem(custom.id, { price: v });
                                  }
                                }}
                                className="w-16 px-2 py-1 font-mono text-xs text-ink bg-surface border border-hairline rounded tabular-nums focus:outline-none focus:ring-2 focus:ring-pine/40"
                              />
                              <span>each</span>
                            </label>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <span className="font-mono text-sm sm:text-base font-medium text-ink tabular-nums">
                            {formatCurrency(custom.price * custom.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveCustomItem(custom.id)}
                            className="inline-flex items-center gap-1 text-xs text-slate-muted hover:text-ink cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-6 bg-canvas border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <span className="text-sm text-slate-muted tabular-nums">
                  {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'} · Total{' '}
                  <strong className="font-mono font-semibold text-ink">
                    {formatCurrency(effectiveTotal)}
                  </strong>
                  {' · '}
                  <span className={effectiveDelta >= 0 ? 'text-pine font-medium' : 'text-amber-800 font-medium'}>
                    {effectiveDelta >= 0
                      ? `${formatCurrency(effectiveDelta)} left`
                      : `${formatCurrency(Math.abs(effectiveDelta))} over`}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onStageChange('checkout')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Proceed to refine & checkout</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 3: REFINE & CHECKOUT */}
        {stage === 'checkout' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Conversational Refinement Agent */}
            <div className="lg:col-span-6 bg-surface border border-hairline rounded-xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Refine constraints
                </h2>
                <p className="text-sm text-slate-muted mt-1">
                  Adjust headcount, trim spend, or swap materials in plain language before you finalize.
                </p>
              </div>

              <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1 pt-2 border-t border-hairline">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-mist text-ink ml-6'
                        : 'bg-pine-soft/75 text-ink mr-4'
                    }`}
                  >
                    <p className="text-[11px] font-medium text-slate-muted mb-1">
                      {msg.role === 'user' ? 'You' : 'Shopping Agent'} · {msg.timestamp}
                    </p>
                    <p>{msg.text}</p>
                    {msg.highlights && msg.highlights.length > 0 && (
                      <p className="mt-1.5 text-xs text-pine">
                        {msg.highlights.join(' · ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendRefinement} className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promptInput}
                    onChange={(e) => setPromptInput(e.target.value)}
                    placeholder="e.g., Cut budget to $180 or remove favors"
                    className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Update
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {FOLLOWUP_SUGGESTIONS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => onSubmitPrompt(chip)}
                      className="px-2.5 py-1.5 text-xs font-medium text-ink bg-canvas border border-hairline hover:border-pine/40 hover:bg-mist rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </form>

              <div className="pt-3 border-t border-hairline flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => onStageChange('review')}
                  className="inline-flex items-center gap-1.5 text-slate-muted hover:text-ink cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to itemized review</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 text-pine hover:text-pine-dark font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Right: Finalize Plan & Checkout */}
            <div className="lg:col-span-6 bg-surface border border-hairline rounded-xl p-6 space-y-6">
              {lastOrder ? (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 text-pine text-sm font-semibold">
                      <CheckCircle2 className="w-5 h-5" strokeWidth={1.75} />
                      <span>Order confirmed locally</span>
                    </div>
                    <h2 className="font-display text-3xl font-semibold text-ink">
                      {lastOrder.orderNumber}
                    </h2>
                    <p className="text-sm text-slate-muted">
                      {lastOrder.fulfillment === 'pickup' ? 'Curbside pickup' : 'Local delivery'} scheduled for {lastOrder.hostName} · Event date {lastOrder.eventDate}
                    </p>
                  </div>

                  <div className="border-t border-b border-hairline py-4 space-y-2.5 max-h-[240px] overflow-y-auto">
                    {lastOrder.items.map((row) => (
                      <div key={row.name} className="flex items-start justify-between gap-4 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium text-ink truncate">{row.name}</p>
                          <p className="text-xs text-slate-muted">
                            {row.quantity} × {row.unitSize}
                          </p>
                        </div>
                        <span className="font-mono text-sm tabular-nums text-ink shrink-0">
                          {formatCurrency(row.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {lastOrder.notes && (
                    <p className="text-xs text-slate-muted">
                      Order note: {lastOrder.notes}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-base font-semibold text-ink">
                    <span>Final total</span>
                    <span className="font-mono tabular-nums">{formatCurrency(lastOrder.subtotal)}</span>
                  </div>

                  <p className="text-xs text-slate-muted">
                    Saved locally in your browser using sample catalog data — no payment was charged and no external API was called.
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onGoToChecklist}
                      className="flex-1 py-2.5 px-4 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Open prep checklist
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDismissOrder();
                        onStageChange('define');
                      }}
                      className="py-2.5 px-4 text-sm font-medium text-ink border border-hairline hover:bg-mist rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Plan another event
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCheckoutSubmit} className="space-y-5">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-ink">
                      Finalize & checkout
                    </h2>
                    <p className="text-sm text-slate-muted mt-1">
                      Confirm fulfillment and place your local party order summary.
                    </p>
                  </div>

                  {/* Fulfillment Toggle */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-ink">Fulfillment method</p>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-mist rounded-lg">
                      <button
                        type="button"
                        onClick={() => setFulfillment('delivery')}
                        className={`py-2 px-3 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
                          fulfillment === 'delivery'
                            ? 'bg-surface text-ink shadow-xs'
                            : 'text-slate-muted hover:text-ink'
                        }`}
                      >
                        Local Delivery
                      </button>
                      <button
                        type="button"
                        onClick={() => setFulfillment('pickup')}
                        className={`py-2 px-3 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
                          fulfillment === 'pickup'
                            ? 'bg-surface text-ink shadow-xs'
                            : 'text-slate-muted hover:text-ink'
                        }`}
                      >
                        Store Pickup
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label htmlFor="checkout-host" className="text-xs font-semibold text-ink">
                        Host name
                      </label>
                      <input
                        id="checkout-host"
                        type="text"
                        required
                        value={hostName}
                        onChange={(e) => setHostName(e.target.value)}
                        placeholder="Jordan Rivera"
                        className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="checkout-date" className="text-xs font-semibold text-ink">
                        Event date
                      </label>
                      <input
                        id="checkout-date"
                        type="date"
                        required
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="checkout-notes" className="text-xs font-semibold text-ink">
                      Substitution or delivery instructions
                    </label>
                    <input
                      id="checkout-notes"
                      type="text"
                      value={checkoutNotes}
                      onChange={(e) => setCheckoutNotes(e.target.value)}
                      placeholder="e.g., No nut-based substitutions; leave on front porch"
                      className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                    />
                  </div>

                  <div className="border-t border-b border-hairline py-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between text-slate-muted">
                      <span>Items ({totalItemCount} planned lines)</span>
                      <span className="font-mono tabular-nums text-ink">
                        {formatCurrency(effectiveTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-muted">
                      <span>
                        {fulfillment === 'pickup' ? 'Curbside pickup' : 'Local delivery'}
                      </span>
                      <span className="font-mono tabular-nums text-ink">
                        {deliveryFee === 0 ? 'Free' : formatCurrency(deliveryFee)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-muted">Budget status</span>
                      <span
                        className={`font-medium tabular-nums ${
                          plan.brief.budget - finalTotal >= 0 ? 'text-pine' : 'text-amber-800'
                        }`}
                      >
                        {plan.brief.budget - finalTotal >= 0
                          ? `${formatCurrency(plan.brief.budget - finalTotal)} under ${formatCurrency(plan.brief.budget)}`
                          : `${formatCurrency(Math.abs(plan.brief.budget - finalTotal))} over ${formatCurrency(plan.brief.budget)}`}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-hairline flex items-center justify-between text-base font-semibold text-ink">
                      <span>Order total</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(finalTotal)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="submit"
                      disabled={totalItemCount === 0}
                      className="flex-1 py-2.5 px-5 text-sm font-medium text-white bg-pine hover:bg-pine-dark disabled:opacity-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Finalize & place order
                    </button>
                    <button
                      type="button"
                      onClick={onAddPlanToBag}
                      className="py-2.5 px-4 text-sm font-medium text-ink bg-canvas border border-hairline hover:bg-mist rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Save to bag
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
