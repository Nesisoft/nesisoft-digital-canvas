import { FILTER_LABELS, type ProjectFilterState } from "@/hooks/useProjectFilters";

/** The filter bar for useProjectFilters, shown only when a filter has something to offer. */
export function ProjectFilterBar({ state, noun = "projects" }: { state: ProjectFilterState; noun?: string }) {
  const { groups, filters, filtering, shown, total, set, clear } = state;
  if (!groups.length) return null;
  return (
    <div className="mb-8 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
        {groups.map(({ key, choices }) => (
          <label key={key} className="flex min-w-0 flex-col gap-1.5 md:w-56">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{FILTER_LABELS[key]}</span>
            <select
              value={filters[key]}
              onChange={(event) => set(key, event.target.value)}
              className="h-11 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-sm text-white outline-none transition-colors focus:border-violet-400/60 focus:ring-2 focus:ring-violet-400/20"
            >
              <option value="">All</option>
              {choices.map((choice) => (
                <option key={choice} value={choice}>
                  {choice}
                </option>
              ))}
            </select>
          </label>
        ))}
        <p className="text-sm text-slate-400 md:ml-auto md:pb-3" aria-live="polite">
          {filtering ? `${shown.length} of ${total} ${noun}` : `${total} ${noun}`}
          {filtering && (
            <button type="button" onClick={clear} className="ml-3 font-medium text-violet-300 hover:text-violet-200">
              Clear
            </button>
          )}
        </p>
      </div>
    </div>
  );
}
