import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CATALOG_BY_ID, STARTER_BUNDLES } from '../data/catalog';
import { formatCurrency } from '../lib/plannerAgent';
import { StarterBundle } from '../types/party';

interface BundlesViewProps {
  onLoadBundleIntoPlanner: (bundle: StarterBundle) => void;
  onAddBundleToBag: (bundle: StarterBundle) => void;
}

export function BundlesView({
  onLoadBundleIntoPlanner,
  onAddBundleToBag,
}: BundlesViewProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section className="max-w-[1200px] mx-auto px-6 py-10 space-y-10 pb-20">
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-medium text-slate-muted">Ready-to-customize blueprints</p>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink">
          Curated Party Bundles
        </h1>
        <p className="text-sm text-slate-muted leading-relaxed">
          Start with a tested combination of tableware, lighting, food, drinks, and cleanup essentials. Load any bundle directly into the planner to adjust guest count or swap individual pieces.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {STARTER_BUNDLES.map((bundle) => {
          const items = bundle.itemIds
            .map((entry) => {
              const item = CATALOG_BY_ID[entry.id];
              return item ? { item, qty: entry.qty } : null;
            })
            .filter((x): x is { item: NonNullable<typeof CATALOG_BY_ID[string]>; qty: number } => Boolean(x));

          const bundleTotal = items.reduce((sum, entry) => sum + entry.item.price * entry.qty, 0);

          return (
            <article
              key={bundle.id}
              className="bg-surface border border-hairline rounded-xl overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-mist border-b border-hairline overflow-hidden">
                {!failedImages[bundle.id] ? (
                  <img
                    src={bundle.imageUrl}
                    alt={bundle.name}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [bundle.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-pine-soft text-pine font-display text-xl">
                    {bundle.name}
                  </div>
                )}
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs text-slate-muted">
                    {bundle.subtitle} · {items.length} curated packs
                  </p>
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="font-display text-2xl font-semibold text-ink">
                      {bundle.name}
                    </h2>
                    <span className="font-mono text-lg font-medium text-ink tabular-nums shrink-0">
                      {formatCurrency(bundleTotal)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-muted leading-relaxed">
                    {bundle.description}
                  </p>

                  <div className="pt-3 border-t border-hairline space-y-1.5">
                    {items.slice(0, 5).map(({ item, qty }) => (
                      <div key={item.id} className="flex items-center justify-between text-xs">
                        <span className="text-ink truncate pr-3">
                          {qty} × {item.name}
                        </span>
                        <span className="font-mono text-slate-muted tabular-nums shrink-0">
                          {formatCurrency(item.price * qty)}
                        </span>
                      </div>
                    ))}
                    {items.length > 5 && (
                      <p className="text-xs text-slate-muted pt-1">
                        + {items.length - 5} more included items
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onLoadBundleIntoPlanner(bundle)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Load in planner</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddBundleToBag(bundle)}
                    className="py-2.5 px-4 text-sm font-medium text-ink bg-canvas border border-hairline hover:bg-mist rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Add bundle
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
