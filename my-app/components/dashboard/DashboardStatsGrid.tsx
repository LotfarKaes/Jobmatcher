"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { pipelineStatsFromBoard } from "@/lib/dashboard/kanban-pipeline-stats";
import { loadKanbanBoard } from "@/lib/dashboard/kanban-storage";
import { IconCalendar, IconFolder, IconSpark } from "./DashboardIcons";
import { StatCard } from "./StatCard";

const STAT_ICONS = {
  pipeline: <IconFolder className="h-5 w-5" />,
  match: <IconSpark className="h-5 w-5" />,
  funnel: <IconCalendar className="h-5 w-5" />,
} as const;

/** Three pipeline stat cards (Kanban board page). */
export function DashboardStatsGrid() {
  const reduceMotion = useReducedMotion();
  const [stats, setStats] = useState(() => pipelineStatsFromBoard(loadKanbanBoard()));

  const sync = useCallback(() => {
    setStats(pipelineStatsFromBoard(loadKanbanBoard()));
  }, []);

  useEffect(() => {
    sync();
    window.addEventListener("kanban-storage-updated", sync);
    return () => window.removeEventListener("kanban-storage-updated", sync);
  }, [sync]);

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Pipeline stats"
      className="grid gap-3 sm:grid-cols-3"
    >
      {stats.map((stat, index) => (
        <motion.div
          key={stat.id}
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.08, duration: 0.4 }}
        >
          <StatCard
            compact
            eyebrow={stat.eyebrow}
            label={stat.label}
            value={stat.value}
            valueSuffix={stat.valueSuffix}
            highlight={stat.highlight}
            icon={STAT_ICONS[stat.id as keyof typeof STAT_ICONS]}
          />
        </motion.div>
      ))}
    </motion.section>
  );
}