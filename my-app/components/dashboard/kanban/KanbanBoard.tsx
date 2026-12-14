"use client";
import { MatchVelocityPanel } from "./MatchVelocityPanel";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  loadKanbanBoard,
  saveKanbanBoard,
  type KanbanBoardState,
} from "@/lib/dashboard/kanban-storage";


import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  KANBAN_CARDS,
  KANBAN_COLUMNS,
  type KanbanCardData,
  type KanbanStageId,
} from "@/lib/dashboard/kanban-content";
import { moveKanbanCard, findColumnForCard } from "@/lib/dashboard/kanban-drag";
import { KanbanColumn } from "./KanbanColumn";
import {
  KanbanToolbar,
  type SortOption,
  type StatusFilter,
  type TierFilter,
} from "./KanbanToolbar";
import { KanbanCard } from "./KanbanCard";
import {
  KanbanCardDetailModal,
  type KanbanCardSavePayload,
} from "./KanbanCardDetailModal";

type BoardState = Record<KanbanStageId, KanbanCardData[]>;

type Selection = {
  cardId: string;
  stageId: KanbanStageId;
} | null;

// function copyInitialBoard(): BoardState {
//   return {
//     saved: [...KANBAN_CARDS.saved],
//     applied: [...KANBAN_CARDS.applied],
//     interview: [...KANBAN_CARDS.interview],
//     offer: [...KANBAN_CARDS.offer],
//     rejected: [...KANBAN_CARDS.rejected],
//   };
// }
function copyInitialBoard(): KanbanBoardState {
  return loadKanbanBoard();
}


export function KanbanBoard() {
  const [board, setBoard] = useState<BoardState>(copyInitialBoard);
  const [activeCard, setActiveCard] = useState<KanbanCardData | null>(null);
  const [selection, setSelection] = useState<Selection>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [tierFilter, setTierFilter] = useState<TierFilter>("All");
  const [sortBy, setSortBy] = useState<SortOption>("Recent");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [showVelocity, setShowVelocity] = useState(false);


  const [company, setCompany] = useState("");
  const [title, setTitle] = useState("");
  const [stageId, setStageId] = useState<KanbanStageId>("saved");
  const [matchPercent, setMatchPercent] = useState("90");
  const [description, setDescription] = useState("");
  const [highPriority, setHighPriority] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  useEffect(() => {
    saveKanbanBoard(board);
  }, [board]);

  const visibleColumns = useMemo(() => {
    if (statusFilter === "Active") {
      return KANBAN_COLUMNS.filter((c) => c.id !== "rejected");
    }
    if (statusFilter === "Closed") {
      return KANBAN_COLUMNS.filter((c) => c.id === "offer" || c.id === "rejected");
    }
    return KANBAN_COLUMNS;
  }, [statusFilter]);

  const processedBoard = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const transformCards = (cards: KanbanCardData[]) => {
      let list = cards;

      if (q) {
        list = list.filter(
          (c) =>
            c.company.toLowerCase().includes(q) ||
            c.title.toLowerCase().includes(q) ||
            (c.description && c.description.toLowerCase().includes(q)),
        );
      }

      if (tierFilter === "High") {
        list = list.filter((c) => (c.matchPercent ?? 0) >= 85);
      } else if (tierFilter === "Mid") {
        list = list.filter((c) => (c.matchPercent ?? 0) < 85);
      }

      if (sortBy === "Match %") {
        list = [...list].sort((a, b) => (b.matchPercent ?? 0) - (a.matchPercent ?? 0));
      } else if (sortBy === "Company") {
        list = [...list].sort((a, b) => a.company.localeCompare(b.company));
      }

      return list;
    };

    return {
      saved: transformCards(board.saved),
      applied: transformCards(board.applied),
      interview: transformCards(board.interview),
      offer: transformCards(board.offer),
      rejected: transformCards(board.rejected),
    };
  }, [board, searchQuery, tierFilter, sortBy]);

  const selectedCard = useMemo(() => {
    if (!selection) {
      return null;
    }
    return board[selection.stageId].find((c) => c.id === selection.cardId) ?? null;
  }, [board, selection]);

  const onDragStart = useCallback((event: DragStartEvent) => {
    const card = event.active.data.current?.card as KanbanCardData | undefined;
    setActiveCard(card ?? null);
  }, []);

  const onDragEnd = useCallback((event: DragEndEvent) => {
    setActiveCard(null);
    const { active, over } = event;
    if (!over) {
      return;
    }

    const cardId = String(active.id);
    const overId = String(over.id);

    setBoard((current) => {
      const next = moveKanbanCard(current, cardId, overId);
      return next ?? current;
    });
    setSelection((prev) => (prev?.cardId === cardId ? null : prev));
  }, []);

  const onDragCancel = useCallback(() => setActiveCard(null), []);

  const openCard = useCallback(
    (cardId: string) => {
      const col = findColumnForCard(board, cardId);
      if (col) {
        setSelection({ cardId, stageId: col });
      }
    },
    [board],
  );

  const handleSave = useCallback((payload: KanbanCardSavePayload) => {
    const { card, stageId: targetStage } = payload;
    setBoard((current) => {
      const from = findColumnForCard(current, card.id);
      if (!from) {
        return current;
      }
      if (from === targetStage) {
        return {
          ...current,
          [targetStage]: current[targetStage].map((c) => (c.id === card.id ? card : c)),
        };
      }
      const next: BoardState = {
        ...current,
        [from]: current[from].filter((c) => c.id !== card.id),
      };
      next[targetStage] = [...next[targetStage], card];
      return next;
    });
    setSelection(null);
  }, []);

  const handleDelete = useCallback((cardId: string) => {
    setBoard((current) => {
      const from = findColumnForCard(current, cardId);
      if (!from) {
        return current;
      }
      return {
        ...current,
        [from]: current[from].filter((c) => c.id !== cardId),
      };
    });
    setSelection(null);
  }, []);

  const handleCreateApplication = (e: FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !title.trim()) {
      return;
    }

    const parsedMatch = Math.min(100, Math.max(1, Number(matchPercent) || 85));

    const newCard: KanbanCardData = {
      id: `custom-${Date.now()}`,
      company: company.trim().toUpperCase(),
      title: title.trim(),
      matchPercent: parsedMatch,
      description: description.trim() || undefined,
      badges: highPriority ? [{ label: "High priority", tone: "accent" }] : undefined,
      footer: "Added just now",
    };

    setBoard((current) => ({
      ...current,
      [stageId]: [newCard, ...current[stageId]],
    }));

    setCompany("");
    setTitle("");
    setStageId("saved");
    setMatchPercent("90");
    setDescription("");
    setHighPriority(false);
    setIsAddModalOpen(false);
  };
  return (
    <section aria-labelledby="kanban-board-heading">
      <p id="kanban-board-heading" className="sr-only">
        Application pipeline and tracker
      </p>
      
       <KanbanToolbar
     query={searchQuery}
     onQueryChange={setSearchQuery}
     statusFilter={statusFilter}
     onStatusChange={setStatusFilter}
     tierFilter={tierFilter}
     onTierChange={setTierFilter}
     sortBy={sortBy}
     onSortChange={setSortBy}
     showVelocity={showVelocity}
     onToggleVelocity={() => setShowVelocity((prev) => !prev)}
     onAddClick={() => setIsAddModalOpen(true)}
   />

   {showVelocity ? <MatchVelocityPanel board={board} /> : null}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        <div
          className={`mt-5 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 ${
            visibleColumns.length <= 2
              ? "lg:grid-cols-2"
              : visibleColumns.length === 4
                ? "lg:grid-cols-4"
                : "lg:grid-cols-5"
          }`}
        >
          {visibleColumns.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              cards={processedBoard[column.id]}
              onViewCard={openCard}
            />
          ))}
        </div>

        <DragOverlay dropAnimation={{ duration: 200 }}>
          {activeCard ? (
            <div className="w-[min(100vw-2rem,16rem)] rotate-1 cursor-grabbing shadow-glow-yellow sm:w-64">
              <KanbanCard card={activeCard} showViewButton={false} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {selectedCard && selection ? (
        <KanbanCardDetailModal
          open
          card={selectedCard}
          stageId={selection.stageId}
          onClose={() => setSelection(null)}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      ) : null}

      {isAddModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-midnight p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-bold text-white">
                Add new <span className="text-accent">application</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-lg p-1 text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateApplication} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70">
                  Company *
                </label>
                <input
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Spotify, Klarna, Volvo"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70">
                  Role / Job Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Frontend Developer"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Stage
                  </label>
                  <select
                    value={stageId}
                    onChange={(e) => setStageId(e.target.value as KanbanStageId)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-midnight px-3 py-2 text-sm text-white focus:border-accent focus:outline-none"
                  >
                    <option value="saved">Saved</option>
                    <option value="applied">Applied</option>
                    <option value="interview">Interview</option>
                    <option value="offer">Offer</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70">
                    AI Match %
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={matchPercent}
                    onChange={(e) => setMatchPercent(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70">
                  Notes / Location
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Malmö · Hybrid, React & TypeScript"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-accent focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-white/80">
                <input
                  type="checkbox"
                  checked={highPriority}
                  onChange={(e) => setHighPriority(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-white/5 accent-yellow-400"
                />
                <span>Mark as High priority</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-accent px-4 py-2 text-sm font-bold text-midnight shadow-glow-yellow transition hover:bg-accent-bright"
                >
                  Add to board
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}
