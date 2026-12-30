import { useState } from 'react';
import {
  AlertCircle,
  ArrowDownCircle,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { CATALOG_BY_ID } from '../data/catalog';
import { formatCurrency, getMissingEssentials } from '../lib/plannerAgent';
import { CartItem, FulfillmentMethod, OrderRecord, PartyTheme } from '../types/party';
import { ProductVisual } from './ProductVisual';

interface BagDrawerProps {
  open: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  budget: number;
  guests: number;
  theme: PartyTheme;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onAddItem: (itemId: string, qty?: number) => void;
  onBudgetChange: (nextBudget: number) => void;
  onClearBag: () => void;
  onTrimToBudget: () => void;
  onPlaceOrder: (hostName: string, eventDate: string, fulfillment: FulfillmentMethod) => OrderRecord;
  lastOrder: OrderRecord | null;
  onDismissOrder: () => void;
}

export function BagDrawer({
  open,
  onClose,
  cartItems,
  budget,
  guests,
  theme,
  onUpdateQty,
  onRemoveItem,
  onAddItem,
  onBudgetChange,
  onClearBag,
  onTrimToBudget,
  onPlaceOrder,
  lastOrder,
  onDismissOrder,
}: BagDrawerProps) {
  const [checkoutMode, setCheckoutMode] = useState(false);
  const [hostName, setHostName] = useState('');
  const [eventDate, setEventDate] = useState('2027-01-16');
  const [fulfillment, setFulfillment] = useState<FulfillmentMethod>('delivery');

  if (!open) return null;

  const resolved = cartItems
    .map((entry) => {
      const item = CATALOG_BY_ID[entry.itemId];
      return item ? { item, quantity: entry.quantity } : null;
    })
    .filter((entry): entry is { item: NonNullable<typeof CATALOG_BY_ID[string]>; quantity: number } => Boolean(entry));

  const subtotal = resolved.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);
  const delta = budget - subtotal;
  const pct = budget > 0 ? Math.min(100, Math.round((subtotal / budget) * 100)) : 0;
  const missing = resolved.length > 0 ? getMissingEssentials(cartItems, theme).slice(0, 2) : [];

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    onPlaceOrder(hostName.trim() || 'Host', eventDate, fulfillment);
    setCheckoutMode(false);
    setHostName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-ink/35 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      <aside className="relative w-full max-w-md bg-surface h-full flex flex-col border-l border-hairline shadow-xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-hairline">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-xl font-semibold text-ink">Shopping Bag</h2>
            <span className="text-sm text-slate-muted tabular-nums">
              {resolved.reduce((acc, e) => acc + e.quantity, 0)} packs
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="p-2 rounded-md text-slate-muted hover:text-ink hover:bg-mist transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Receipt View */}
        {lastOrder ? (
          <div className="flex-1 overflow-y-auto p-6 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-pine text-sm font-semibold">
                  <CheckCircle2 className="w-5 h-5" strokeWidth={1.75} />
                  <span>Order confirmed locally</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-ink">
                  {lastOrder.orderNumber}
                </h3>
                <p className="text-sm text-slate-muted">
                  {lastOrder.fulfillment === 'pickup' ? 'Store pickup' : 'Local delivery'} for {lastOrder.hostName} · {lastOrder.eventDate}
                </p>
              </div>

              <div className="border-t border-b border-hairline py-4 space-y-3">
                {lastOrder.items.map((row) => (
                  <div key={row.name} className="flex items-start justify-between gap-4 text-sm">
                    <div>
                      <p className="font-medium text-ink">{row.name}</p>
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

              <div className="flex items-center justify-between text-base font-semibold text-ink">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatCurrency(lastOrder.subtotal)}</span>
              </div>

              <p className="text-xs text-slate-muted leading-relaxed">
                This confirmation is stored in your browser for demo planning — no payment was processed and no external service was called.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                onDismissOrder();
                onClose();
              }}
              className="mt-6 w-full py-2.5 px-4 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            {/* Budget Meter */}
            <div className="px-6 py-4 bg-canvas border-b border-hairline space-y-2.5">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="bag-budget-input" className="text-xs font-medium text-slate-muted">
                  Target budget
                </label>
                <div className="flex items-center gap-1">
                  <span className="text-sm font-mono text-slate-muted">$</span>
                  <input
                    id="bag-budget-input"
                    type="number"
                    min={25}
                    max={5000}
                    value={budget}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!Number.isNaN(val) && val > 0) onBudgetChange(val);
                    }}
                    className="w-20 text-right font-mono text-sm font-medium text-ink bg-surface border border-hairline rounded-md px-2 py-1 tabular-nums focus:outline-none focus:ring-2 focus:ring-pine/40"
                  />
                </div>
              </div>

              <div className="h-1.5 w-full bg-hairline rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    delta >= 0 ? 'bg-pine' : 'bg-amber-700'
                  }`}
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={`inline-flex items-center gap-1.5 font-medium ${delta >= 0 ? 'text-pine' : 'text-amber-800'}`}>
                  {delta < 0 && <AlertCircle className="w-3.5 h-3.5" strokeWidth={2} />}
                  <span className="tabular-nums">
                    {delta >= 0
                      ? `${formatCurrency(delta)} remaining`
                      : `${formatCurrency(Math.abs(delta))} over budget`}
                  </span>
                </span>
                <span className="text-slate-muted tabular-nums">
                  {formatCurrency(subtotal / Math.max(1, guests))} / guest
                </span>
              </div>

              {delta < 0 && resolved.length > 0 && (
                <button
                  type="button"
                  onClick={onTrimToBudget}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-pine hover:text-pine-dark underline underline-offset-4 cursor-pointer"
                >
                  <ArrowDownCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Trim swaps to fit budget</span>
                </button>
              )}
            </div>

            {/* Items List */}
            <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-hairline">
              {resolved.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <ShoppingBag className="w-8 h-8 text-slate-muted mx-auto" strokeWidth={1.5} />
                  <p className="text-sm font-medium text-ink">Your shopping bag is empty</p>
                  <p className="text-xs text-slate-muted max-w-[240px] mx-auto">
                    Add your complete party plan from the Planner or browse individual supplies in the Catalog.
                  </p>
                </div>
              ) : (
                resolved.map(({ item, quantity }) => (
                  <div key={item.id} className="py-4 flex gap-3.5">
                    <ProductVisual item={item} compact className="w-16 h-16 rounded-md shrink-0 border border-hairline/60" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-ink truncate">{item.name}</h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="text-slate-muted hover:text-ink p-0.5 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                      <p className="text-xs text-slate-muted mt-0.5">
                        {item.unitSize} · {formatCurrency(item.price)} each
                      </p>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center border border-hairline rounded-md bg-canvas">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, -1)}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="p-1.5 text-slate-muted hover:text-ink cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-mono font-medium tabular-nums text-ink">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, 1)}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="p-1.5 text-slate-muted hover:text-ink cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="font-mono text-sm font-medium tabular-nums text-ink">
                          {formatCurrency(item.price * quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}

              {/* Missing Essentials Suggestions */}
              {missing.length > 0 && !checkoutMode && (
                <div className="pt-5 pb-2 space-y-3">
                  <p className="text-xs font-semibold text-ink">Suggested essentials missing from your bag</p>
                  <div className="space-y-2">
                    {missing.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 py-2 px-3 bg-canvas rounded-md border border-hairline"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-ink truncate">{item.name}</p>
                          <p className="text-[11px] text-slate-muted tabular-nums">
                            {item.unitSize} · {formatCurrency(item.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddItem(item.id, 1)}
                          className="text-xs font-medium text-pine hover:text-pine-dark whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer / Checkout Form */}
            {resolved.length > 0 && (
              <div className="p-6 border-t border-hairline bg-surface space-y-4">
                {checkoutMode ? (
                  <form onSubmit={handleConfirm} className="space-y-3">
                    <p className="text-xs font-semibold text-ink">Local checkout</p>
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-mist rounded-lg">
                      <button
                        type="button"
                        onClick={() => setFulfillment('delivery')}
                        className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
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
                        className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          fulfillment === 'pickup'
                            ? 'bg-surface text-ink shadow-xs'
                            : 'text-slate-muted hover:text-ink'
                        }`}
                      >
                        Store Pickup
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5">
                      <input
                        type="text"
                        required
                        placeholder="Host name"
                        value={hostName}
                        onChange={(e) => setHostName(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                      />
                      <input
                        type="date"
                        required
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setCheckoutMode(false)}
                        className="flex-1 py-2.5 px-4 text-sm font-medium text-ink border border-hairline rounded-md hover:bg-mist transition-colors cursor-pointer"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-2.5 px-4 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer"
                      >
                        Confirm order
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm text-slate-muted">
                        <span>Estimated shipping</span>
                        <span>Free on sample plans</span>
                      </div>
                      <div className="flex items-center justify-between text-base font-semibold text-ink">
                        <span>Subtotal</span>
                        <span className="font-mono tabular-nums">{formatCurrency(subtotal)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={onClearBag}
                        className="px-3.5 py-2.5 text-sm font-medium text-slate-muted hover:text-ink border border-hairline rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setCheckoutMode(true)}
                        className="flex-1 py-2.5 px-4 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Reserve shopping list
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
