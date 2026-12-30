import { useMemo, useState } from 'react';
import { Check, Minus, Plus, Search, X } from 'lucide-react';
import { CATALOG } from '../data/catalog';
import { formatCurrency } from '../lib/plannerAgent';
import { CatalogItem, DietaryTag, ProductCategory } from '../types/party';
import { ProductVisual } from './ProductVisual';

interface CatalogViewProps {
  onAddToBag: (itemId: string, qty: number) => void;
}

const CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  ProductCategory.Tableware,
  ProductCategory.Decor,
  ProductCategory.Food,
  ProductCategory.Drinks,
  ProductCategory.Favors,
  ProductCategory.Essentials,
];

const QUICK_TAGS: { id: DietaryTag; label: string }[] = [
  { id: 'eco-friendly', label: 'Eco-friendly' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'gluten-free', label: 'Gluten-free' },
  { id: 'non-alcoholic', label: 'Non-alcoholic' },
  { id: 'reusable', label: 'Reusable' },
];

export function CatalogView({ onAddToBag }: CatalogViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | ProductCategory>('All');
  const [activeTags, setActiveTags] = useState<DietaryTag[]>([]);
  const [sortBy, setSortBy] = useState<'curated' | 'price-asc' | 'price-desc'>('curated');
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = CATALOG.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (activeTags.some((t) => !item.tags.includes(t))) return false;
      if (q) {
        const hay = `${item.name} ${item.brand} ${item.category} ${item.description} ${item.colorway}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [search, category, activeTags, sortBy]);

  const toggleTag = (tag: DietaryTag) => {
    setActiveTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleQuickAdd = (itemId: string) => {
    onAddToBag(itemId, 1);
    setJustAddedId(itemId);
    window.setTimeout(() => setJustAddedId((curr) => (curr === itemId ? null : curr)), 1200);
  };

  return (
    <section className="max-w-[1200px] mx-auto px-6 py-10 space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-muted">Sample catalog</p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink mt-1">
            Party Supplies Catalog
          </h1>
          <p className="text-sm text-slate-muted mt-2 max-w-[58ch]">
            {CATALOG.length} curated items across tableware, decor, grazing boards, zero-proof drinks, favors, and serving essentials.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search supplies..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40"
            />
          </div>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2 text-sm bg-surface border border-hairline rounded-md focus:outline-none focus:ring-2 focus:ring-pine/40 shrink-0"
          >
            <option value="curated">Curated</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Category & Attribute Filter Controls */}
      <div className="space-y-4 border-b border-hairline pb-5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <div className="inline-flex items-center gap-1 p-1 bg-mist rounded-lg">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-slate-muted hover:text-ink'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-muted mr-1">Filter by attribute:</span>
          {QUICK_TAGS.map((tag) => {
            const active = activeTags.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-pine text-white border-pine'
                    : 'bg-surface text-ink border-hairline hover:bg-mist'
                }`}
              >
                {tag.label}
              </button>
            );
          })}
          {(activeTags.length > 0 || category !== 'All' || search.trim() !== '') && (
            <button
              type="button"
              onClick={() => {
                setActiveTags([]);
                setCategory('All');
                setSearch('');
              }}
              className="text-xs font-medium text-slate-muted hover:text-ink underline underline-offset-4 ml-2 cursor-pointer"
            >
              Clear filters
            </button>
          )}
          <span className="ml-auto text-xs text-slate-muted tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center space-y-3 border border-hairline rounded-xl bg-surface">
          <p className="text-base font-medium text-ink">No matching items found</p>
          <p className="text-sm text-slate-muted">Try removing a dietary filter or broadening your search term.</p>
          <button
            type="button"
            onClick={() => {
              setActiveTags([]);
              setCategory('All');
              setSearch('');
            }}
            className="text-sm font-medium text-pine underline underline-offset-4 cursor-pointer"
          >
            Show all items
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {filtered.map((item) => {
            const added = justAddedId === item.id;
            return (
              <article
                key={item.id}
                className="group bg-surface border border-hairline rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedItem(item);
                    setModalQty(1);
                  }}
                  className="text-left block w-full cursor-pointer"
                >
                  <ProductVisual item={item} className="w-full aspect-[4/3] border-b border-hairline/70" />
                </button>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs text-slate-muted">
                      {item.category} · {item.unitSize}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(item);
                        setModalQty(1);
                      }}
                      className="text-left block cursor-pointer"
                    >
                      <h2 className="text-base font-semibold text-ink group-hover:text-pine transition-colors">
                        {item.name}
                      </h2>
                    </button>
                    {item.tags.length > 0 && (
                      <p className="text-xs text-slate-muted pt-0.5">
                        {item.tags.slice(0, 3).join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-hairline">
                    <span className="font-mono text-base font-medium text-ink tabular-nums">
                      {formatCurrency(item.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQuickAdd(item.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        added
                          ? 'bg-pine-soft text-pine border border-pine/30'
                          : 'bg-canvas text-ink border border-hairline hover:bg-pine hover:text-white hover:border-pine'
                      }`}
                    >
                      {added ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </>
                      ) : (
                        <span>Add to bag</span>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Product Detail Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.name}
        >
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
            onClick={() => setSelectedItem(null)}
          />
          <div className="relative w-full max-w-2xl bg-surface rounded-xl border border-hairline shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              aria-label="Close product details"
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-surface/90 text-slate-muted hover:text-ink border border-hairline cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <ProductVisual item={selectedItem} className="w-full aspect-[4/3] md:aspect-auto md:h-full" />

            <div className="p-6 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="text-xs text-slate-muted">
                  {selectedItem.brand} · {selectedItem.category}
                </p>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  {selectedItem.name}
                </h2>
                <p className="font-mono text-xl font-medium text-ink tabular-nums">
                  {formatCurrency(selectedItem.price)}{' '}
                  <span className="text-xs font-sans font-normal text-slate-muted">
                    / {selectedItem.unitSize}
                  </span>
                </p>
                <p className="text-sm text-slate-muted leading-relaxed">
                  {selectedItem.description}
                </p>
                <p className="text-xs text-slate-muted border-t border-hairline pt-3">
                  Hosting note: {selectedItem.prepNote}
                </p>
                {selectedItem.tags.length > 0 && (
                  <p className="text-xs text-pine">
                    {selectedItem.tags.join(' · ')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-hairline rounded-md bg-canvas">
                  <button
                    type="button"
                    onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-2 text-slate-muted hover:text-ink cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-3 font-mono text-sm font-medium tabular-nums text-ink">
                    {modalQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setModalQty((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="p-2 text-slate-muted hover:text-ink cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onAddToBag(selectedItem.id, modalQty);
                    setSelectedItem(null);
                  }}
                  className="flex-1 py-2.5 px-4 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  Add {formatCurrency(selectedItem.price * modalQty)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
