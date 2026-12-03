<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- All AI/RAG logic lives in one server function, `src/lib/civic-ai.functions.ts`; keep it in one readable file because the team is learning.
- Retrieval uses `hybrid_search_documents`: Postgres prefix full-text search plus 768-dimensional Gemini Embedding 2 vectors fused with reciprocal rank; keyword-only fallback keeps answers available during embedding outages.
- Maintain the official catalog offline using `scripts/catalog.ts`; never crawl sources or write embeddings during citizen requests, so public endpoints cannot modify catalog data.
- Retire old catalog records via `is_active`, and clear stale vectors on content changes; historical sources stay available without affecting retrieval.
- Merge lexical and semantic candidates with weighted RRF (10% keyword, 90% semantic, k=10); keep live paraphrase regressions so generic terms cannot displace the correct service.
- The AI must return JSON matching `ANSWER_SCHEMA`; citations are built server-side from the returned source numbers so links always point to real retrieved documents.
- Keep curated topic/FAQ starters in `src/lib/topics.ts` and browsing in `src/components/Topics.tsx`; pass selections through the existing Chat preset flow so there is only one question-submission path.
- Keep life-event definitions and source-linked preparation templates in `src/lib/life-events.ts`; label generated requests as drafts because they do not replace institution-prescribed forms.
- Keep the citizen wallet, checklist and generated forms only in React state in the always-mounted workspace; closing retains local work, reloading clears it, and no wallet data enters network calls.
- Use `src/lib/privacy.ts` at chat submission and server validation before retrieval or inference; shared sanitization prevents direct callers from bypassing EMBG masking.
- Generate previews and offline HTML from the same `PreparedForm` data in `src/lib/life-event-forms.ts`; editing wallet values invalidates old forms to prevent stale personal details.
