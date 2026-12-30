import { ShoppingBag } from 'lucide-react';
import { ActiveView } from '../types/party';

interface TopNavProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  bagCount: number;
  onOpenBag: () => void;
}

const NAV_ITEMS: { id: ActiveView; label: string }[] = [
  { id: 'planner', label: 'Planner' },
  { id: 'catalog', label: 'Catalog' },
  { id: 'bundles', label: 'Bundles' },
  { id: 'checklist', label: 'Checklist' },
];

export function TopNav({ activeView, onNavigate, bagCount, onOpenBag }: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur-sm border-b border-hairline">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('planner')}
          className="font-display text-[22px] sm:text-[28px] leading-normal py-0.5 font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 truncate max-w-[62vw] sm:max-w-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine rounded-sm"
        >
          Shopping Agent
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine rounded-sm ${
                  isActive
                    ? 'text-ink font-semibold'
                    : 'text-slate-muted hover:text-ink font-medium'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-pine"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-pine hover:bg-pine-dark rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
            <span className="tabular-nums">Bag ({bagCount})</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        className="flex md:hidden items-center justify-between px-6 pb-2.5 pt-1 gap-4 overflow-x-auto"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-sm whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors ${
                isActive
                  ? 'border-pine text-ink font-semibold'
                  : 'border-transparent text-slate-muted font-medium'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
