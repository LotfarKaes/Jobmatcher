/** Demo cover-letter action for job match cards. */
export function CoverLetterActionButton() {
  return (
    <button
      type="button"
      className="group flex w-full flex-col items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-center transition hover:border-accent/45 hover:bg-accent/10"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/20 text-accent transition group-hover:bg-accent/20">
        <IconAutoAwesome />
      </span>
      <span className="text-[11px] font-semibold leading-tight text-white/85 group-hover:text-accent sm:text-xs">
        1-Click Cover Letter
      </span>
    </button>
  );
}

function IconAutoAwesome() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="m19 9 1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9ZM11.5 9.5 9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5ZM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15Z" />
    </svg>
  );
}