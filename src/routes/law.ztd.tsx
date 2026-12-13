import { createFileRoute } from "@tanstack/react-router";
import { LawGuide } from "@/components/LawGuide";
import { LAW_TITLE } from "@/lib/law";

export const Route = createFileRoute("/law/ztd")({
  validateSearch: (search: Record<string, unknown>): { page?: number; q?: string } => {
    const page = Math.floor(Number(search["page"]));
    const q = typeof search["q"] === "string" ? search["q"].slice(0, 1000) : "";
    return { ...(page >= 1 ? { page } : {}), ...(q ? { q } : {}) };
  },
  head: () => ({ meta: [{ title: `${LAW_TITLE} — CivicAI` }] }),
  component: LawGuidePage,
});

function LawGuidePage() {
  const { page = 1, q } = Route.useSearch();
  return <LawGuide page={page} quote={q} />;
}
