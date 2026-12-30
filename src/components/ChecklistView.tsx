import { Check, Download, Trash2 } from 'lucide-react';
import { exportShoppingListCsv, formatCurrency } from '../lib/plannerAgent';
import { CatalogItem, ChecklistTask, SavedPlanRecord } from '../types/party';

interface ChecklistViewProps {
  tasks: ChecklistTask[];
  onToggleTask: (taskId: string) => void;
  onResetChecks: () => void;
  exportSource: { item: CatalogItem; quantity: number }[];
  savedPlans: SavedPlanRecord[];
  onLoadSavedPlan: (record: SavedPlanRecord) => void;
  onDeleteSavedPlan: (id: string) => void;
}

const PHASES: ChecklistTask['phase'][] = [
  '1 Week Before',
  '2 Days Before',
  'Morning Of',
  'Final Hour',
];

export function ChecklistView({
  tasks,
  onToggleTask,
  onResetChecks,
  exportSource,
  savedPlans,
  onLoadSavedPlan,
  onDeleteSavedPlan,
}: ChecklistViewProps) {
  const completedCount = tasks.filter((t) => t.done).length;

  const handleDownloadCsv = () => {
    const csv = exportShoppingListCsv(exportSource);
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

  return (
    <section className="max-w-[1200px] mx-auto px-6 py-10 space-y-12 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-muted">
            Generated from your current party items
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink">
            Prep Checklist & Saved Plans
          </h1>
          <p className="text-sm text-slate-muted tabular-nums">
            {completedCount} of {tasks.length} hosting tasks completed
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onResetChecks}
            className="px-3.5 py-2 text-xs font-medium text-ink bg-surface border border-hairline hover:bg-mist rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Reset checks
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={exportSource.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-pine hover:bg-pine-dark disabled:opacity-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Timeline Checklist */}
        <div className="lg:col-span-7 space-y-6">
          {PHASES.map((phase) => {
            const phaseTasks = tasks.filter((t) => t.phase === phase);
            if (phaseTasks.length === 0) return null;

            return (
              <div key={phase} className="bg-surface border border-hairline rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 bg-canvas border-b border-hairline flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-ink">{phase}</h2>
                  <span className="text-xs text-slate-muted tabular-nums">
                    {phaseTasks.filter((t) => t.done).length}/{phaseTasks.length}
                  </span>
                </div>
                <div className="divide-y divide-hairline">
                  {phaseTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="w-full px-5 py-3.5 flex items-start gap-3 text-left hover:bg-canvas/70 transition-colors cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors ${
                          task.done
                            ? 'bg-pine border-pine text-white'
                            : 'bg-surface border-slate-muted/50'
                        }`}
                      >
                        {task.done && <Check className="w-3 h-3" strokeWidth={2.5} />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm leading-snug ${
                            task.done ? 'line-through text-slate-muted' : 'text-ink'
                          }`}
                        >
                          {task.label}
                        </p>
                        {task.sourceItem && (
                          <p className="text-xs text-slate-muted mt-0.5">
                            For {task.sourceItem}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Saved Plan Snapshots */}
        <aside className="lg:col-span-5 bg-surface border border-hairline rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-hairline">
            <h2 className="font-display text-xl font-semibold text-ink">
              Saved Plans
            </h2>
            <p className="text-xs text-slate-muted mt-0.5">
              Stored locally in your browser so you can compare budgets or themes.
            </p>
          </div>

          {savedPlans.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-ink">No saved plans yet</p>
              <p className="text-xs text-slate-muted">
                Click "Save plan" inside the Planner to bookmark a snapshot here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-hairline">
              {savedPlans.map((record) => (
                <div key={record.id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {record.brief.theme}
                      </p>
                      <p className="text-xs text-slate-muted mt-0.5 tabular-nums">
                        {record.brief.guests} guests · {record.items.length} items · Saved {record.savedAt}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-medium text-ink tabular-nums shrink-0">
                      {formatCurrency(record.totalCost)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onLoadSavedPlan(record)}
                      className="text-xs font-medium text-pine hover:text-pine-dark underline underline-offset-4 cursor-pointer"
                    >
                      Load into planner
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedPlan(record.id)}
                      aria-label={`Delete saved ${record.brief.theme} plan`}
                      className="inline-flex items-center gap-1 text-xs text-slate-muted hover:text-ink ml-auto cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
