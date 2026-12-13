import { openLaw } from "@/lib/law";

/** Law guide book: closed in headers, open inside the guide. */
export function GuideIcon({ open = false, className = "h-10 w-10" }: { open?: boolean; className?: string }) {
  if (open) {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
        <g stroke="#10233d" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M4 16v38q15-4 28 3 13-7 28-3V16z" fill="#2f7fd1" />
          <path d="M9 10q13-4 23 4v37q-10-7-23-4zM55 10q-13-4-23 4v37q10-7 23-4z" fill="#fff" />
          <path d="M15 21l11 2M15 29l11 2M15 37l11 2" strokeWidth="2.5" />
        </g>
        <path d="M39 23q0-5 5-5t5 4.5q0 2.5-2.5 4t-2.5 4.5" fill="none" stroke="#f0a018" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="44" cy="37" r="2.4" fill="#f0a018" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <g stroke="#10233d" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M10 53V11q0-6 6-6h37v44H16q-6 0-6 6t6 6h37V49" fill="#fff" />
        <path d="M10 53V11q0-6 6-6h37v44H16q-4 0-6 4z" fill="#2f7fd1" />
        <path d="M19 5v44" fill="none" />
        <path d="M19 55h28" fill="none" strokeWidth="2.5" />
        <path d="M40 55v8l4-3 4 3v-8z" fill="#f4b740" strokeWidth="2.5" />
      </g>
      <path d="M30 22q0-7 6.5-7t6.5 6q0 3.5-3.5 5.5t-3 5" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="36.5" cy="39" r="3" fill="#fff" />
    </svg>
  );
}

export function GuideLink() {
  return (
    <a
      href="/law/ztd"
      onClick={(event) => openLaw(event, { page: 1 })}
      aria-label="Водич: закони и прописи"
      title="Водич: закони и прописи"
      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <GuideIcon className="h-9 w-9" />
    </a>
  );
}
