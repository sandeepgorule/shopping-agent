import { useEffect, useMemo, useState } from 'react';
import { AssistantWidget } from './components/AssistantWidget';
import { BagDrawer } from './components/BagDrawer';
import { BundlesView } from './components/BundlesView';
import { CatalogView } from './components/CatalogView';
import { ChecklistView } from './components/ChecklistView';
import { PlannerView } from './components/PlannerView';
import { TopNav } from './components/TopNav';
import { CATALOG, CATALOG_BY_ID } from './data/catalog';
import {
  actionToStage,
  AssistantAction,
  AssistantChatMessage,
  replyAsShoppingAssistant,
} from './lib/assistantEngine';
import {
  buildPartyPlan,
  DEFAULT_BRIEF,
  formatCurrency,
  generateChecklist,
  processAgentTurn,
} from './lib/plannerAgent';
import {
  ActiveView,
  AgentMessage,
  CartItem,
  CatalogItem,
  CustomListItem,
  FulfillmentMethod,
  OrderRecord,
  PartyBrief,
  PartyTheme,
  PartyVibe,
  PlannerStage,
  SavedPlanRecord,
  StarterBundle,
} from './types/party';

const STORAGE_KEY = 'cymbalmart-party-planner-v2';

interface StoredState {
  cart: CartItem[];
  savedPlans: SavedPlanRecord[];
  doneTasks: Record<string, boolean>;
  brief: Partial<PartyBrief>;
  orderCounter: number;
  assistantChat: AssistantChatMessage[];
  customItems: CustomListItem[];
}

function loadStoredState(): Partial<StoredState> {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem('fete-party-planner-v1');
    if (!raw) return {};
    return JSON.parse(raw) as Partial<StoredState>;
  } catch {
    return {};
  }
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export default function App() {
  const initial = useMemo(() => loadStoredState(), []);

  const [activeView, setActiveView] = useState<ActiveView>('planner');
  const [plannerStage, setPlannerStage] = useState<PlannerStage>('define');
  const [bagOpen, setBagOpen] = useState(false);

  const [brief, setBrief] = useState<PartyBrief>(() => {
    const stored = initial.brief ?? {};
    const validTheme =
      stored.theme && Object.values(PartyTheme).includes(stored.theme)
        ? stored.theme
        : DEFAULT_BRIEF.theme;
    const validVibe =
      stored.vibe && Object.values(PartyVibe).includes(stored.vibe)
        ? stored.vibe
        : DEFAULT_BRIEF.vibe;
    return {
      ...DEFAULT_BRIEF,
      ...stored,
      theme: validTheme,
      vibe: validVibe,
      requiredTags: stored.requiredTags ?? DEFAULT_BRIEF.requiredTags,
    };
  });
  const [preferredTier, setPreferredTier] = useState<'low' | 'mid' | 'high' | undefined>(undefined);
  const [manualSlots, setManualSlots] = useState<CatalogItem['slot'][]>([]);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [swapOverrides, setSwapOverrides] = useState<Record<string, string>>({});
  const [quantityOverrides, setQuantityOverrides] = useState<Record<string, number>>({});
  const [customItems, setCustomItems] = useState<CustomListItem[]>(() => initial.customItems ?? []);
  const [lastRemoved, setLastRemoved] = useState<
    | { kind: 'catalog'; itemId: string; label: string }
    | { kind: 'custom'; item: CustomListItem; label: string }
    | null
  >(null);

  const [cart, setCart] = useState<CartItem[]>(() => initial.cart ?? []);
  const [savedPlans, setSavedPlans] = useState<SavedPlanRecord[]>(() => initial.savedPlans ?? []);
  const [doneTasks, setDoneTasks] = useState<Record<string, boolean>>(() => initial.doneTasks ?? {});
  const [orderCounter, setOrderCounter] = useState<number>(() => initial.orderCounter ?? 1042);
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);

  const [planAddedFeedback, setPlanAddedFeedback] = useState(false);
  const [snapshotSavedFeedback, setSnapshotSavedFeedback] = useState(false);

  const plan = useMemo(
    () =>
      buildPartyPlan(brief, {
        preferredTier,
        excludedIds,
        swapOverrides,
        manualSlots,
      }),
    [brief, preferredTier, excludedIds, swapOverrides, manualSlots]
  );

  const [messages, setMessages] = useState<AgentMessage[]>(() => [
    {
      id: 'welcome',
      role: 'agent',
      timestamp: formatTimeNow(),
      text: `Welcome to Shopping Agent. I have ${CATALOG.length} built-in sample supplies ready. Define your event or ask to adjust headcount, budget, or dietary constraints anytime.`,
    },
  ]);

  const [assistantMessages, setAssistantMessages] = useState<AssistantChatMessage[]>(() =>
    initial.assistantChat && initial.assistantChat.length > 0
      ? initial.assistantChat
      : [
          {
            id: 'assistant-welcome',
            role: 'assistant',
            timestamp: formatTimeNow(),
            text: `Hi! I'm Shopping Assistant. I run locally with zero API keys required. Ask me to find party items, check your budget, spot missing essentials, answer delivery questions, or adjust your plan.`,
          },
        ]
  );

  // Persist user cart, brief, custom items, saved snapshots, checklist progress, and assistant chat locally
  useEffect(() => {
    try {
      const payload: StoredState = {
        cart,
        savedPlans,
        doneTasks,
        brief,
        orderCounter,
        assistantChat: assistantMessages.slice(-24),
        customItems,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [cart, savedPlans, doneTasks, brief, orderCounter, assistantMessages, customItems]);

  const totalBagCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const appendMessage = (msg: Omit<AgentMessage, 'id' | 'timestamp'>) => {
    setMessages((prev) => [
      ...prev.slice(-14),
      {
        ...msg,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: formatTimeNow(),
      },
    ]);
  };

  const handleSubmitPrompt = (text: string) => {
    appendMessage({ role: 'user', text });

    const result = processAgentTurn(text, {
      brief,
      preferredTier,
      manualSlots,
      excludedIds,
      swapOverrides,
    });

    setBrief(result.updatedBrief);
    setPreferredTier(result.preferredTier);
    setManualSlots(result.manualSlots);
    setExcludedIds(result.excludedIds);
    setSwapOverrides(result.swapOverrides);
    setQuantityOverrides({});
    setLastOrder(null);

    appendMessage({
      role: 'agent',
      text: result.reply,
      highlights: result.highlights,
    });
  };

  const handleGenerateFromBrief = (nextBrief: PartyBrief) => {
    // Also parse any helpful intent keywords inside specialRequests
    const reqText = nextBrief.specialRequests.trim();
    const baseState = {
      brief: nextBrief,
      preferredTier,
      manualSlots,
      excludedIds: [] as string[],
      swapOverrides,
    };

    if (reqText) {
      const parsed = processAgentTurn(reqText, baseState);
      setBrief(parsed.updatedBrief);
      setPreferredTier(parsed.preferredTier);
      setManualSlots(parsed.manualSlots);
      setExcludedIds(parsed.excludedIds);
      setSwapOverrides(parsed.swapOverrides);
      setQuantityOverrides({});
      appendMessage({
        role: 'agent',
        text: `Built your ${parsed.updatedBrief.theme.toLowerCase()} shopping list (${parsed.updatedBrief.vibe}) for ${parsed.updatedBrief.guests} guests with a ${formatCurrency(parsed.updatedBrief.budget)} budget: ${parsed.plan.items.length} curated items totaling ${formatCurrency(parsed.plan.totalCost)}.`,
        highlights: parsed.highlights,
      });
    } else {
      const built = buildPartyPlan(nextBrief, {
        preferredTier,
        manualSlots,
        excludedIds: [],
        swapOverrides,
      });
      setExcludedIds([]);
      setQuantityOverrides({});
      appendMessage({
        role: 'agent',
        text: `Built your ${nextBrief.theme.toLowerCase()} shopping list (${nextBrief.vibe}) for ${nextBrief.guests} guests under ${formatCurrency(nextBrief.budget)}: ${built.items.length} curated items totaling ${formatCurrency(built.totalCost)}.`,
      });
    }
    setLastOrder(null);
  };

  const handleUpdateBrief = (patch: Partial<PartyBrief>) => {
    setBrief((prev) => {
      const next = { ...prev, ...patch };
      if (patch.theme && patch.theme !== prev.theme) {
        setSwapOverrides({});
        setManualSlots([]);
        setExcludedIds([]);
        setQuantityOverrides({});
      }
      return next;
    });
  };

  const handleSwapItem = (slot: CatalogItem['slot'], nextItemId: string) => {
    const nextItem = CATALOG_BY_ID[nextItemId];
    if (!nextItem) return;
    setExcludedIds((prev) => prev.filter((id) => id !== nextItemId));
    setSwapOverrides((prev) => ({ ...prev, [slot]: nextItemId }));
    appendMessage({
      role: 'agent',
      text: `Swapped in ${nextItem.name} (${formatCurrency(nextItem.price)} per ${nextItem.unitSize.toLowerCase()}).`,
    });
  };

  const handleOverrideQuantity = (itemId: string, nextQty: number) => {
    setQuantityOverrides((prev) => ({ ...prev, [itemId]: nextQty }));
  };

  const handleRemoveFromPlan = (itemId: string) => {
    const removed = CATALOG_BY_ID[itemId];
    setExcludedIds((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
    if (removed) {
      setLastRemoved({ kind: 'catalog', itemId, label: removed.name });
      appendMessage({
        role: 'agent',
        text: `Removed ${removed.name} from your active shopping list.`,
      });
    }
  };

  const handleAddCatalogItemToPlan = (itemId: string) => {
    const item = CATALOG_BY_ID[itemId];
    if (!item) return;

    const existing = plan.items.find((entry) => entry.item.id === itemId);
    if (existing) {
      const currentQty = quantityOverrides[itemId] ?? existing.quantity;
      setQuantityOverrides((prev) => ({ ...prev, [itemId]: currentQty + 1 }));
      appendMessage({
        role: 'agent',
        text: `Increased ${item.name} quantity to ${currentQty + 1} (+${formatCurrency(item.price)}).`,
      });
      return;
    }

    const slotOccupied = plan.items.some(
      (entry) => entry.item.slot === item.slot && entry.item.id !== itemId
    );

    if (slotOccupied) {
      const existingCustom = customItems.find((c) => c.id === `extra-${itemId}`);
      if (existingCustom) {
        setCustomItems((prev) =>
          prev.map((c) =>
            c.id === `extra-${itemId}` ? { ...c, quantity: c.quantity + 1 } : c
          )
        );
      } else {
        setCustomItems((prev) => [
          ...prev,
          {
            id: `extra-${itemId}`,
            name: item.name,
            category: item.category,
            price: item.price,
            quantity: 1,
            unitSize: item.unitSize,
          },
        ]);
      }
      setLastRemoved(null);
      appendMessage({
        role: 'agent',
        text: `Added ${item.name} (${formatCurrency(item.price)}) to your list alongside your existing ${item.category.toLowerCase()} selection.`,
      });
      return;
    }

    setExcludedIds((prev) => prev.filter((id) => id !== itemId));
    setManualSlots((prev) => (prev.includes(item.slot) ? prev : [...prev, item.slot]));
    setSwapOverrides((prev) => ({ ...prev, [item.slot]: itemId }));
    setLastRemoved(null);
    appendMessage({
      role: 'agent',
      text: `Added ${item.name} (${formatCurrency(item.price)}) to your shopping list and recalculated totals.`,
    });
  };

  const handleAddCustomItem = (entry: Omit<CustomListItem, 'id'>) => {
    const created: CustomListItem = {
      ...entry,
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setCustomItems((prev) => [...prev, created]);
    appendMessage({
      role: 'agent',
      text: `Added custom item ${created.name} (${created.quantity} × ${formatCurrency(created.price)}) and updated your budget total.`,
    });
  };

  const handleUpdateCustomItem = (id: string, patch: Partial<CustomListItem>) => {
    setCustomItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveCustomItem = (id: string) => {
    const target = customItems.find((item) => item.id === id);
    if (!target) return;
    setCustomItems((prev) => prev.filter((item) => item.id !== id));
    setLastRemoved({ kind: 'custom', item: target, label: target.name });
  };

  const handleUndoRemove = () => {
    if (!lastRemoved) return;
    if (lastRemoved.kind === 'catalog') {
      setExcludedIds((prev) => prev.filter((id) => id !== lastRemoved.itemId));
    } else {
      setCustomItems((prev) => [...prev, lastRemoved.item]);
    }
    setLastRemoved(null);
  };

  const handleAddMissingEssential = (itemId: string) => {
    const item = CATALOG_BY_ID[itemId];
    if (!item) return;
    setExcludedIds((prev) => prev.filter((id) => id !== itemId));
    setManualSlots((prev) => (prev.includes(item.slot) ? prev : [...prev, item.slot]));
    setSwapOverrides((prev) => ({ ...prev, [item.slot]: itemId }));
    appendMessage({
      role: 'agent',
      text: `Added essential ${item.name} (${formatCurrency(item.price)}) to your list.`,
    });
  };

  const handleAutoAlignBudget = () => {
    setPreferredTier('low');
    setSwapOverrides({});
    setQuantityOverrides({});
    const aligned = buildPartyPlan(brief, {
      preferredTier: 'low',
      excludedIds,
      manualSlots,
      swapOverrides: {},
    });
    appendMessage({
      role: 'agent',
      text: `Aligned your list to fit your ${formatCurrency(brief.budget)} budget: ${aligned.items.length} items now total ${formatCurrency(aligned.totalCost)} (${aligned.budgetDelta >= 0 ? `${formatCurrency(aligned.budgetDelta)} remaining` : `${formatCurrency(Math.abs(aligned.budgetDelta))} over`}).`,
      highlights: aligned.adjustmentsMade.slice(0, 3),
    });
  };

  const handleResetPlan = () => {
    setBrief(DEFAULT_BRIEF);
    setPreferredTier(undefined);
    setManualSlots([]);
    setExcludedIds([]);
    setSwapOverrides({});
    setQuantityOverrides({});
    setCustomItems([]);
    setLastRemoved(null);
    setLastOrder(null);
    setPlannerStage('define');
    setMessages([
      {
        id: `reset-${Date.now()}`,
        role: 'agent',
        timestamp: formatTimeNow(),
        text: `Reset to the default ${DEFAULT_BRIEF.theme.toLowerCase()} brief for ${DEFAULT_BRIEF.guests} guests under ${formatCurrency(DEFAULT_BRIEF.budget)}.`,
      },
    ]);
  };

  const handleAddToBag = (itemId: string, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === itemId);
      if (existing) {
        return prev.map((c) =>
          c.itemId === itemId ? { ...c, quantity: c.quantity + qty } : c
        );
      }
      return [...prev, { itemId, quantity: qty }];
    });
    setLastOrder(null);
  };

  const handleAddPlanToBag = () => {
    setCart(
      plan.items.map((entry) => ({
        itemId: entry.item.id,
        quantity: quantityOverrides[entry.item.id] ?? entry.quantity,
      }))
    );
    setLastOrder(null);
    setPlanAddedFeedback(true);
    window.setTimeout(() => setPlanAddedFeedback(false), 1600);
    setBagOpen(true);
  };

  const handleSaveSnapshot = () => {
    const items = plan.items.map((entry) => ({
      itemId: entry.item.id,
      quantity: quantityOverrides[entry.item.id] ?? entry.quantity,
    }));
    const totalCost = items.reduce((sum, entry) => {
      const item = CATALOG_BY_ID[entry.itemId];
      return sum + (item ? item.price * entry.quantity : 0);
    }, 0);

    const record: SavedPlanRecord = {
      id: `plan-${Date.now()}`,
      savedAt: new Date().toLocaleDateString([], { month: 'short', day: 'numeric' }),
      brief: { ...brief },
      items,
      totalCost,
    };

    setSavedPlans((prev) => [record, ...prev].slice(0, 8));
    setSnapshotSavedFeedback(true);
    window.setTimeout(() => setSnapshotSavedFeedback(false), 1600);
  };

  const handleLoadSavedPlan = (record: SavedPlanRecord) => {
    setBrief({
      ...DEFAULT_BRIEF,
      ...record.brief,
      requiredTags: record.brief.requiredTags ?? [],
    });
    const overrides: Record<string, string> = {};
    const qOverrides: Record<string, number> = {};
    const slots: CatalogItem['slot'][] = [];

    record.items.forEach(({ itemId, quantity }) => {
      const item = CATALOG_BY_ID[itemId];
      if (!item) return;
      overrides[item.slot] = item.id;
      qOverrides[item.id] = quantity;
      if (!slots.includes(item.slot)) slots.push(item.slot);
    });

    setExcludedIds([]);
    setSwapOverrides(overrides);
    setQuantityOverrides(qOverrides);
    setManualSlots(slots);
    setActiveView('planner');
    setPlannerStage('review');
    appendMessage({
      role: 'agent',
      text: `Loaded saved ${record.brief.theme.toLowerCase()} plan for ${record.brief.guests} guests (${formatCurrency(record.totalCost)}).`,
    });
  };

  const handleLoadBundleIntoPlanner = (bundle: StarterBundle) => {
    setActiveView('planner');
    setPlannerStage('review');
    handleSubmitPrompt(bundle.prompt);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddBundleToBag = (bundle: StarterBundle) => {
    setCart((prev) => {
      const next = [...prev];
      bundle.itemIds.forEach(({ id, qty }) => {
        const idx = next.findIndex((c) => c.itemId === id);
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        } else {
          next.push({ itemId: id, quantity: qty });
        }
      });
      return next;
    });
    setLastOrder(null);
    setBagOpen(true);
  };

  const handleUpdateCartQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.itemId === itemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveCartItem = (itemId: string) => {
    setCart((prev) => prev.filter((c) => c.itemId !== itemId));
  };

  const handleTrimBagToBudget = () => {
    setCart((prev) => {
      let runningTotal = prev.reduce((sum, entry) => {
        const item = CATALOG_BY_ID[entry.itemId];
        return sum + (item ? item.price * entry.quantity : 0);
      }, 0);

      if (runningTotal <= brief.budget) return prev;

      const updated = prev.map((entry) => ({ ...entry }));
      const indicesByCost = updated
        .map((entry, idx) => ({ idx, price: CATALOG_BY_ID[entry.itemId]?.price ?? 0 }))
        .sort((a, b) => b.price - a.price);

      for (const { idx } of indicesByCost) {
        if (runningTotal <= brief.budget) break;
        const current = CATALOG_BY_ID[updated[idx].itemId];
        if (!current) continue;
        const cheaper = CATALOG.filter(
          (candidate) => candidate.slot === current.slot && candidate.price < current.price
        ).sort((a, b) => a.price - b.price)[0];

        if (cheaper) {
          runningTotal -= (current.price - cheaper.price) * updated[idx].quantity;
          updated[idx].itemId = cheaper.id;
        }
      }
      return updated;
    });
  };

  const handleFinalizePlanOrder = (details: {
    hostName: string;
    eventDate: string;
    fulfillment: FulfillmentMethod;
    notes: string;
  }): OrderRecord => {
    const catalogOrderItems = plan.items.map((entry) => {
      const qty = quantityOverrides[entry.item.id] ?? entry.quantity;
      return {
        name: entry.item.name,
        unitSize: entry.item.unitSize,
        quantity: qty,
        lineTotal: entry.item.price * qty,
      };
    });

    const customOrderItems = customItems.map((entry) => ({
      name: `${entry.name} (custom)`,
      unitSize: entry.unitSize,
      quantity: entry.quantity,
      lineTotal: entry.price * entry.quantity,
    }));

    const items = [...catalogOrderItems, ...customOrderItems];

    const itemsTotal = items.reduce((sum, row) => sum + row.lineTotal, 0);
    const deliveryFee = details.fulfillment === 'delivery' && itemsTotal < 150 ? 9 : 0;

    const record: OrderRecord = {
      orderNumber: `CM-${orderCounter}`,
      placedAt: new Date().toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
      hostName: details.hostName,
      eventDate: details.eventDate,
      fulfillment: details.fulfillment,
      notes: details.notes,
      items,
      subtotal: itemsTotal + deliveryFee,
      estimatedDelivery:
        details.fulfillment === 'pickup' ? 'Ready for store pickup' : 'Local delivery scheduled',
    };

    setOrderCounter((n) => n + 1);
    setLastOrder(record);
    setCart([]);
    return record;
  };

  const handlePlaceBagOrder = (
    hostName: string,
    eventDate: string,
    fulfillment: FulfillmentMethod
  ): OrderRecord => {
    const items = cart
      .map((entry) => {
        const item = CATALOG_BY_ID[entry.itemId];
        if (!item) return null;
        return {
          name: item.name,
          unitSize: item.unitSize,
          quantity: entry.quantity,
          lineTotal: item.price * entry.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const subtotal = items.reduce((sum, row) => sum + row.lineTotal, 0);
    const record: OrderRecord = {
      orderNumber: `CM-${orderCounter}`,
      placedAt: new Date().toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
      hostName,
      eventDate,
      fulfillment,
      items,
      subtotal,
      estimatedDelivery:
        fulfillment === 'pickup' ? 'Ready for store pickup' : 'Local delivery scheduled',
    };

    setOrderCounter((n) => n + 1);
    setLastOrder(record);
    setCart([]);
    return record;
  };

  // Checklist pulls from active bag if populated, otherwise from the live planner list
  const checklistItems = useMemo(() => {
    if (cart.length > 0) {
      return cart
        .map((entry) => {
          const item = CATALOG_BY_ID[entry.itemId];
          return item ? { item, quantity: entry.quantity } : null;
        })
        .filter((x): x is { item: CatalogItem; quantity: number } => Boolean(x));
    }
    return plan.items.map((entry) => ({
      item: entry.item,
      quantity: quantityOverrides[entry.item.id] ?? entry.quantity,
    }));
  }, [cart, plan.items, quantityOverrides]);

  const checklistTasks = useMemo(
    () => generateChecklist(checklistItems, brief, doneTasks),
    [checklistItems, brief, doneTasks]
  );

  const effectivePlanTotal = useMemo(
    () =>
      plan.items.reduce((sum, entry) => {
        const qty = quantityOverrides[entry.item.id] ?? entry.quantity;
        return sum + entry.item.price * qty;
      }, 0) + customItems.reduce((sum, entry) => sum + entry.price * entry.quantity, 0),
    [plan.items, quantityOverrides, customItems]
  );

  const handleAssistantSend = (text: string) => {
    const userMsg: AssistantChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: formatTimeNow(),
    };

    const response = replyAsShoppingAssistant(text, {
      brief,
      preferredTier,
      manualSlots,
      excludedIds,
      swapOverrides,
      cart,
      planTotal: effectivePlanTotal,
      planCount: plan.items.length + customItems.length,
      activeView,
    });

    if (response.planTurn) {
      const result = response.planTurn;
      setBrief(result.updatedBrief);
      setPreferredTier(result.preferredTier);
      setManualSlots(result.manualSlots);
      setExcludedIds(result.excludedIds);
      setSwapOverrides(result.swapOverrides);
      setQuantityOverrides({});
      setLastOrder(null);
      appendMessage({ role: 'user', text });
      appendMessage({
        role: 'agent',
        text: result.reply,
        highlights: result.highlights,
      });
    }

    const botMsg: AssistantChatMessage = {
      id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'assistant',
      text: response.text,
      timestamp: formatTimeNow(),
      suggestedItems: response.suggestedItems,
      actions: response.actions,
    };

    setAssistantMessages((prev) => [...prev.slice(-22), userMsg, botMsg]);
  };

  const handleAssistantAction = (action: AssistantAction['type']) => {
    if (action === 'open_bag') {
      setBagOpen(true);
      return;
    }
    if (action === 'trim_bag') {
      handleTrimBagToBudget();
      setAssistantMessages((prev) => [
        ...prev,
        {
          id: `a-trim-${Date.now()}`,
          role: 'assistant',
          timestamp: formatTimeNow(),
          text: `Swapped higher-priced items in your bag for lower-cost alternatives to bring it closer to your ${formatCurrency(brief.budget)} target.`,
          actions: [{ label: 'Open bag', type: 'open_bag' }],
        },
      ]);
      return;
    }
    if (action === 'go_catalog') {
      setActiveView('catalog');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (action === 'go_checklist') {
      setActiveView('checklist');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const targetStage = actionToStage(action);
    if (targetStage) {
      setActiveView('planner');
      setPlannerStage(targetStage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleClearAssistantChat = () => {
    setAssistantMessages([
      {
        id: `assistant-reset-${Date.now()}`,
        role: 'assistant',
        timestamp: formatTimeNow(),
        text: `Chat cleared. Ask me to find items in the sample catalog, check your budget, spot missing essentials, or update your event plan.`,
      },
    ]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <TopNav
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        bagCount={totalBagCount}
        onOpenBag={() => setBagOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'planner' && (
          <PlannerView
            plan={plan}
            stage={plannerStage}
            onStageChange={setPlannerStage}
            messages={messages}
            onSubmitPrompt={handleSubmitPrompt}
            onGenerateFromBrief={handleGenerateFromBrief}
            onUpdateBrief={handleUpdateBrief}
            onSwapItem={handleSwapItem}
            onOverrideQuantity={handleOverrideQuantity}
            onRemoveFromPlan={handleRemoveFromPlan}
            onUndoRemove={handleUndoRemove}
            lastRemovedLabel={lastRemoved?.label ?? null}
            onAddCatalogItemToPlan={handleAddCatalogItemToPlan}
            customItems={customItems}
            onAddCustomItem={handleAddCustomItem}
            onUpdateCustomItem={handleUpdateCustomItem}
            onRemoveCustomItem={handleRemoveCustomItem}
            onAutoAlignBudget={handleAutoAlignBudget}
            onAddMissingEssential={handleAddMissingEssential}
            onAddPlanToBag={handleAddPlanToBag}
            onSaveSnapshot={handleSaveSnapshot}
            onResetPlan={handleResetPlan}
            onBrowseCatalog={() => {
              setActiveView('catalog');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoToChecklist={() => {
              setActiveView('checklist');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onFinalizePlanOrder={handleFinalizePlanOrder}
            lastOrder={lastOrder}
            onDismissOrder={() => setLastOrder(null)}
            quantityOverrides={quantityOverrides}
            planAddedFeedback={planAddedFeedback}
            snapshotSavedFeedback={snapshotSavedFeedback}
          />
        )}

        {activeView === 'catalog' && <CatalogView onAddToBag={handleAddToBag} />}

        {activeView === 'bundles' && (
          <BundlesView
            onLoadBundleIntoPlanner={handleLoadBundleIntoPlanner}
            onAddBundleToBag={handleAddBundleToBag}
          />
        )}

        {activeView === 'checklist' && (
          <ChecklistView
            tasks={checklistTasks}
            onToggleTask={(taskId) =>
              setDoneTasks((prev) => ({ ...prev, [taskId]: !prev[taskId] }))
            }
            onResetChecks={() => setDoneTasks({})}
            exportSource={checklistItems}
            savedPlans={savedPlans}
            onLoadSavedPlan={handleLoadSavedPlan}
            onDeleteSavedPlan={(id) =>
              setSavedPlans((prev) => prev.filter((p) => p.id !== id))
            }
          />
        )}
      </main>

      <footer className="border-t border-hairline bg-surface">
        <div className="max-w-[1200px] mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-muted">
          <p>
            Shopping Agent · Built-in sample catalog ({CATALOG.length} curated supplies) stored locally in your browser.
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView('planner')}
              className="hover:text-ink cursor-pointer"
            >
              Planner
            </button>
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className="hover:text-ink cursor-pointer"
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => setActiveView('bundles')}
              className="hover:text-ink cursor-pointer"
            >
              Bundles
            </button>
            <button
              type="button"
              onClick={() => setActiveView('checklist')}
              className="hover:text-ink cursor-pointer"
            >
              Checklist
            </button>
          </div>
        </div>
      </footer>

      <BagDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        cartItems={cart}
        budget={brief.budget}
        guests={brief.guests}
        theme={brief.theme}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onAddItem={handleAddToBag}
        onBudgetChange={(nextBudget) => setBrief((prev) => ({ ...prev, budget: nextBudget }))}
        onClearBag={() => setCart([])}
        onTrimToBudget={handleTrimBagToBudget}
        onPlaceOrder={handlePlaceBagOrder}
        lastOrder={lastOrder}
        onDismissOrder={() => setLastOrder(null)}
      />

      <AssistantWidget
        messages={assistantMessages}
        onSendMessage={handleAssistantSend}
        onAddItem={(itemId) => handleAddToBag(itemId, 1)}
        onAction={handleAssistantAction}
        onClearChat={handleClearAssistantChat}
      />
    </div>
  );
}
