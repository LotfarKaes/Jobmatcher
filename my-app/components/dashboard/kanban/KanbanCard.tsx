import type { KanbanBadge, KanbanCardData } from "@/lib/dashboard/kanban-content";

type KanbanCardProps = {
  card: KanbanCardData;
  onView?: (cardId: string) => void;
  showViewButton?: boolean;
};

export function KanbanCard({ card, onView, showViewButton = true }: KanbanCardProps) {
  const companyInitial = card.company?.trim().charAt(0).toUpperCase() || "J";

  const matchBadgeStyle =
    card.matchPercent != null && card.matchPercent >= 90
      ? "bg-emerald-500/15 text-emerald-300 ring-emerald-400/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
      : card.matchPercent != null && card.matchPercent >= 75
        ? "bg-accent/15 text-accent ring-accent/40 shadow-[0_0_12px_rgba(250,204,21,0.18)]"
        : "bg-white/10 text-white/75 ring-white/20";

  const leftStripStyle =
    card.matchPercent != null && card.matchPercent >= 90
      ? "from-emerald-400/80 via-emerald-400/30 to-transparent"
      : card.matchPercent != null && card.matchPercent >= 75
        ? "from-accent/80 via-accent/30 to-transparent"
        : "from-white/30 via-white/10 to-transparent";

  return (
    <article className="group relative overflow-hidden rounded-xl border border-white/10 border-t-white/20 bg-gradient-to-b from-midnight/95 to-midnight/80 p-3.5 shadow-[0_6px_18px_-4px_rgba(0,0,0,0.45)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-1 hover:border-accent/35 hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.65),0_0_16px_rgba(250,204,21,0.12)] active:scale-[0.99] active:shadow-2xl">
      {/* Верхний световой блик при наведении */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-accent/70 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

      {/* Тонкая вертикальная полоска-акцент слева */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-gradient-to-b opacity-60 transition-opacity duration-200 group-hover:opacity-100 ${leftStripStyle}`}
      />

      {/* Верхняя строка: аватар + полное название компании + бейдж процента */}
      <div className="flex items-center justify-between gap-2 pl-1">
        <div className="flex min-w-0 items-center gap-2">
          <div
            aria-hidden
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/[0.07] text-[11px] font-extrabold text-white/85 shadow-inner transition-all duration-200 group-hover:border-accent/45 group-hover:bg-accent/10 group-hover:text-accent"
          >
            {companyInitial}
          </div>
          <p className="truncate text-[10px] font-bold uppercase tracking-wider text-white/60 transition-colors group-hover:text-white/80">
            {card.company}
          </p>
        </div>

        {card.matchPercent != null ? (
          <span
            title="AI match score"
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tracking-tight ring-1 transition-transform duration-200 group-hover:scale-105 ${matchBadgeStyle}`}
          >
            {card.matchPercent}%
          </span>
        ) : null}
      </div>

      {/* Заголовок должности на всю ширину карточки */}
      <h4 className="mt-2 break-words pl-1 text-sm font-bold leading-snug text-white transition-colors group-hover:text-white">
        {card.title}
      </h4>

      {card.description ? (
        <p className="mt-2 line-clamp-2 pl-1 text-xs leading-relaxed text-white/55">
          {card.description}
        </p>
      ) : null}

      {card.badges?.length ? (
        <ul className="mt-2.5 flex flex-wrap gap-1.5 pl-1">
          {card.badges.map((b) => (
            <li key={b.label}>
              <Badge badge={b} />
            </li>
          ))}
        </ul>
      ) : null}

      {card.interviewEvent ? (
        <div className="mt-3 ml-1 rounded-lg border border-accent/25 bg-accent/[0.06] p-2.5 text-xs shadow-inner">
          <p className="font-semibold text-white/90">{card.interviewEvent.title}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-white/65">
            <span aria-hidden>📅</span>
            {card.interviewEvent.when}
          </p>
        </div>
      ) : null}

      {card.deadline ? (
        <p className="mt-2 ml-1 flex items-center gap-1.5 rounded-md bg-rose-500/10 px-2 py-1 text-[11px] font-medium text-rose-300 ring-1 ring-rose-500/25 shadow-sm">
          <span aria-hidden>⏰</span>
          {card.deadline}
        </p>
      ) : null}

      <div className="mt-3 ml-1 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px] text-white/50">
        {card.footer ? <span className="truncate">{card.footer}</span> : <span />}
        <div className="flex shrink-0 items-center gap-2">
          {showViewButton && onView ? (
            <button
              type="button"
              className="group/btn inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/90 shadow-sm transition-all duration-200 hover:border-accent/60 hover:bg-accent/15 hover:text-accent hover:shadow-[0_0_12px_rgba(250,204,21,0.2)]"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onView(card.id)}
            >
              <span>View</span>
              <span
                aria-hidden
                className="inline-block transition-transform duration-200 group-hover/btn:translate-x-0.5"
              >
                →
              </span>
            </button>
          ) : null}
          {card.actionLink ? (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              className="font-semibold text-accent transition-colors hover:text-accent-bright"
            >
              {card.actionLink}
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function Badge({ badge }: { badge: KanbanBadge }) {
  const styles = {
    accent: "bg-accent/15 text-accent ring-accent/35 shadow-sm",
    brand: "bg-brand/20 text-brand-light ring-brand/35 shadow-sm",
    warn: "bg-amber-500/15 text-amber-300 ring-amber-500/35 shadow-sm",
    muted: "bg-white/[0.06] text-white/65 ring-white/15",
  };
  return (
    <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1 ${styles[badge.tone]}`}>
      {badge.label}
    </span>
  );
}
