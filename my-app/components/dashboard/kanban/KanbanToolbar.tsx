"use client";

export type StatusFilter = "All" | "Active" | "Closed";
export type TierFilter = "All" | "High" | "Mid";
export type SortOption = "Recent" | "Match %" | "Company";

type KanbanToolbarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusChange: (value: StatusFilter) => void;
  tierFilter: TierFilter;
  onTierChange: (value: TierFilter) => void;
  sortBy: SortOption;
  onSortChange: (value: SortOption) => void;
  showVelocity: boolean;
  onToggleVelocity: () => void;
  onAddClick: () => void;
};

export function KanbanToolbar({
  query,
  onQueryChange,
  statusFilter,
  onStatusChange,
  tierFilter,
  onTierChange,
  sortBy,
  onSortChange,
  showVelocity,
  onToggleVelocity,
  onAddClick,
}: KanbanToolbarProps) {
  const hasActiveFilters =
    query.trim() !== "" || statusFilter !== "All" || tierFilter !== "All" || sortBy !== "Recent";

  const handleReset = () => {
    onQueryChange("");
    onStatusChange("All");
    onTierChange("All");
    onSortChange("Recent");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold text-white sm:text-2xl">
          Application pipeline <span className="text-accent">&amp; tracker</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onToggleVelocity}
            aria-pressed={showVelocity}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
              showVelocity
                ? "border-accent bg-accent/15 text-accent shadow-[0_0_16px_rgba(250,204,21,0.18)]"
                : "border-white/15 bg-white/5 text-white/80 hover:border-brand/40 hover:text-white"
            }`}
          >
            {showVelocity ? "Hide velocity" : "Match velocity"}
          </button>
          <button
            type="button"
            onClick={onAddClick}
            className="rounded-xl bg-accent px-4 py-2 text-sm font-bold text-midnight shadow-glow-yellow transition hover:bg-accent-bright active:scale-95"
          >
            + Add application
          </button>
        </div>
      </div>

      <div className="glass-panel grid grid-cols-1 gap-3 rounded-2xl p-3 sm:grid-cols-2 lg:flex lg:flex-row lg:flex-wrap lg:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Filter by company or role…"
          className="w-full min-w-0 flex-1 rounded-lg border border-white/10 bg-midnight px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent sm:col-span-2 lg:min-w-[12rem]"
        />

        <label className="flex min-w-0 items-center justify-between gap-2 text-xs text-white/55 sm:justify-start">
          <span>Status</span>
          <select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value as StatusFilter)}
            className="rounded-lg border border-white/10 bg-midnight px-2 py-2 text-sm text-white focus:border-accent focus:outline-none"
          >
            <option value="All">All</option>
            <option value="Active">Active</option>
            <option value="Closed">Closed</option>
          </select>
        </label>

        <label className="flex min-w-0 items-center justify-between gap-2 text-xs text-white/55 sm:justify-start">
          <span>Tier</span>
          <select
            value={tierFilter}
            onChange={(e) => onTierChange(e.target.value as TierFilter)}
            className="rounded-lg border border-white/10 bg-midnight px-2 py-2 text-sm text-white focus:border-accent focus:outline-none"
          >
            <option value="All">All</option>
            <option value="High">High (85%+)</option>
            <option value="Mid">Mid (&lt;85%)</option>
          </select>
        </label>

        <label className="flex min-w-0 items-center justify-between gap-2 text-xs text-white/55 sm:justify-start">
          <span>Sort</span>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="rounded-lg border border-white/10 bg-midnight px-2 py-2 text-sm text-white focus:border-accent focus:outline-none"
          >
            <option value="Recent">Recent</option>
            <option value="Match %">Match %</option>
            <option value="Company">Company</option>
          </select>
        </label>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent/20 sm:ml-auto"
          >
            Reset filters
          </button>
        ) : null}
      </div>
    </div>
  );
}
