import type { ReactNode } from "react";

export type StatCardProps = {
  eyebrow: string;
  label: string;
  value: string;
  valueSuffix?: string;
  badge?: string;
  trend?: string;
  trendUp?: boolean;
  hint?: string;
  highlight?: boolean;
  icon?: ReactNode;
  compact?: boolean;
};

/** One metric tile on the dashboard overview (props = easy to test and reuse). */
export function StatCard({
  eyebrow,
  label,
  value,
  valueSuffix,
  badge,
  trend,
  trendUp,
  hint,
  highlight,
  icon,
  compact = false,
}: StatCardProps) {
  return (
    <article
      className={`glass-panel flex flex-col ${
        compact ? "rounded-xl p-3 sm:p-4" : "rounded-2xl p-5 sm:p-6"
      } ${highlight ? "ring-1 ring-accent/30 shadow-glow-yellow" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className={`font-bold uppercase tracking-widest text-white/45 ${
              compact ? "text-[9px]" : "text-[10px]"
            }`}
          >
            {eyebrow}
          </p>
          <h3 className={`mt-0.5 font-medium text-white/80 ${compact ? "text-xs" : "text-sm"}`}>
            {label}
          </h3>
        </div>
        {icon ? (
          <div
            className={`flex shrink-0 items-center justify-center rounded-lg bg-white/5 text-accent ${
              compact ? "h-8 w-8" : "h-10 w-10 rounded-xl"
            }`}
          >
            {icon}
          </div>
        ) : null}
      </div>

      <p
        className={`font-bold tracking-tight text-white ${
          compact ? "mt-2 text-2xl sm:text-3xl" : "mt-4 text-4xl sm:text-5xl"
        }`}
      >
        {highlight ? (
          <span className="text-accent">
            {value}
            {valueSuffix ? (
              <span
                className={`font-semibold text-white/50 ${
                  compact ? "text-lg" : "text-2xl"
                }`}
              >
                {valueSuffix}
              </span>
            ) : null}
          </span>
        ) : (
          <>
            {value}
            {valueSuffix ? (
              <span
                className={`font-semibold text-white/50 ${compact ? "text-lg" : "text-2xl"}`}
              >
                {valueSuffix}
              </span>
            ) : null}
          </>
        )}
      </p>

      {!compact ? (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {badge ? (
              <span
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  highlight
                    ? "bg-accent/20 text-accent"
                    : "bg-emerald-500/15 text-emerald-300"
                }`}
              >
                {badge}
              </span>
            ) : null}
            {trend ? (
              <span
                className={`text-xs font-medium ${trendUp ? "text-emerald-400" : "text-white/55"}`}
              >
                {trendUp ? "▲ " : ""}
                {trend}
              </span>
            ) : null}
          </div>

          {hint ? <p className="mt-4 text-xs leading-relaxed text-white/45">{hint}</p> : null}
        </>
      ) : null}
    </article>
  );
}