# CivicAI — Team Guide & Tasks (`TEAM.md`)

**Hackathon:** AJ HACK – VEZILKA (Dec 12–13, 2026)  
**Golden Rule:** Everyone works on **their own Git branch** and **their own files** so we never overwrite each other's work.  
*(Need deep database column specs or TypeScript contracts? They are all in [`AGENTS.md`](./AGENTS.md), which your AI coding assistant reads automatically.)*

---

## 1. Who Builds What (Your Branch & Tasks)

### Alex — Branch: `feat/rvf-business`
- **2-Pass AI Verification (RVF):** Add the second verification pass (`VERIFY_MODEL`) in `src/lib/civic-ai.functions.ts` so every AI answer is double-checked against the retrieved `uslugi.gov.mk` sources.
- **Starting a Business (`ТП / ДООЕЛ`):** Refine the `nov-biznis` steps, required documents, and draft form templates in `src/lib/life-events.ts`.
- **Batch Form Auto-Fill:** Polish one-click batch preparation and printable/HTML export in `src/lib/life-event-forms.ts` and `src/components/LifeEventWorkspace.tsx`.
- **Database Guardian:** Manage `data/services.json`, `scripts/catalog.ts`, and any approved SQL migrations.

### Rudina — Branch: `feat/newborn-privacy`
- **Zero-PII Privacy Shield:** Maintain and strengthen 13-digit Macedonian EMBG redaction (`[ЕМБГ_ЗАШТИТЕН]`) in `src/lib/privacy.ts`, its tests in `src/test/privacy.test.ts`, and the live UI privacy shield indicator in `src/components/Chat.tsx` (or a new `src/components/PrivacyShieldBadge.tsx`).
- **Newborn Life Event (`Новороденче`):** Refine the `novorodence` steps (УВМК → МВР → ФЗО → МТСП), fields, and draft form templates in `src/lib/life-events.ts`.

### Bojan — Branch: `feat/vezilka-multimodal`
- **Python Multimodal Service:** Build an isolated FastAPI app inside `multimodal-service/` that connects to VEZILKA's **PaddleOCR** (reading Macedonian Cyrillic documents) and **Whisper / Moonshine / OmniVoice** (voice input/output).
- **TypeScript Bridge:** Create a small helper `src/lib/multimodal-client.ts` that calls your FastAPI service.
- **Minimal Chat Hook:** Add a small mic / upload button in `src/components/Chat.tsx` that puts the recognized text into the chat input (so Rudina's EMBG shield automatically protects it before sending).

---

## 2. File Ownership (How We Avoid Merge Conflicts)

| Person | Files You Own | Stay Out Of |
| --- | --- | --- |
| **Alex** | `src/lib/civic-ai.functions.ts`, `src/lib/life-event-forms.ts`, `src/components/LifeEventWorkspace.tsx`, `scripts/catalog.ts`, `data/services.json`, `supabase/`, `drizzle/migrations/`, retrieval & form tests | `src/lib/privacy.ts`, `multimodal-service/`, `novorodence` block in `life-events.ts` |
| **Rudina** | `src/lib/privacy.ts`, `src/test/privacy.test.ts`, privacy badge UI, **`novorodence` block ONLY** in `src/lib/life-events.ts` | `src/lib/civic-ai.functions.ts`, `multimodal-service/`, `nov-biznis` block in `life-events.ts` |
| **Bojan** | `multimodal-service/**`, `src/lib/multimodal-client.ts`, minimal mic/upload hook in `src/components/Chat.tsx` | `src/lib/civic-ai.functions.ts`, `src/lib/life-events.ts`, `src/lib/privacy.ts` |

**Two Simple Rules for Shared Files:**
1. **`src/lib/life-events.ts`:** Rudina edits **only** `id: "novorodence"`. Alex edits **only** `id: "nov-biznis"` and `id: "licni-dokumenti"`. Do not rename the shared TypeScript types at the top of the file.
2. **Never edit auto-generated files:** `src/routeTree.gen.ts`, `src/integrations/supabase/*`, `drizzle/schema.ts`, `src/generated/ai-gateway/*`.

---

## 3. Shared Database & Data Template (Read Before Coding)

1. **One Shared Supabase Project:** All 3 teammates connect to the **exact same Supabase database** (`uxdpfnsvidpcokjvsbtk`). Copy the shared `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from our private team chat into your local `.env`. **Never commit `.env` to Git.**
2. **Schema Freeze Rule:** Never change tables or columns manually in the Supabase web dashboard. If we ever need a database change, we write an additive SQL migration in `supabase/migrations/` and sync with Alex first.
3. **Keep Business & Newborn Matching the Same Template:**
   - Every life event in `src/lib/life-events.ts` uses the same 5 citizen fields (`fullName`, `embg`, `address`, `municipality`, `phone`) plus its own event `fields`.
   - Every field ID listed inside `step.form_template.fields` **must exist** in `CITIZEN_FIELDS` or that event's `fields` list (otherwise tests will fail).
   - Never guess fees, deadlines, or required documents—if not confirmed from `uslugi.gov.mk`, leave `required_documents: []` and use the standard *"Не е потврден..."* note.
   - *(Full SQL schema for `public.documents`, `hybrid_search_documents` RPC, and exact TypeScript templates are documented in [`AGENTS.md`](./AGENTS.md).)*

---

## 4. Simple Daily Git Workflow

**Never push directly to `main`.** Always work on your branch:

```bash
# 1. Switch to your branch and grab latest updates from main
git checkout feat/<your-branch>
git fetch origin
git merge origin/main

# 2. Before pushing, verify everything works
npm test -- --run
npm run build
git status   # Make sure .env is NOT listed!

# 3. Commit & push your branch, then open a Pull Request on GitHub
git add <your-files>
git commit -m "feat: short description of what you built"
git push -u origin feat/<your-branch>
```

**Daily 21:00 Sync:** Every evening at **21:00**, we merge passing PRs into `main` in order (**Rudina → Alex → Bojan**), run `npm test -- --run && npm run build` on `main`, and pull the fresh `main` back into our branches.

---

## 5. Dec 12 VEZILKA Cutover (30-Second `.env` Swap)

On hackathon day, we switch from Google AI Studio to VEZILKA GPUs with **zero code changes**:

- [ ] **1. Edit 5 lines in `.env`:**
  ```dotenv
  LLM_BASE_URL=<VEZILKA_OPENAI_COMPATIBLE_URL>
  LLM_API_KEY=<VEZILKA_API_KEY>
  RESEARCH_MODEL=Qwen/Qwen3.8-27B-FP8
  VERIFY_MODEL=google/gemma-4-31B-it
  EMBED_MODEL=google/embeddinggemma-2
  ```
- [ ] **2. Sync Catalog Embeddings (Alex):** Ensure `public.documents` embeddings & `hybrid_search_documents` `embedding_model` match `google/embeddinggemma-2` (768-dim). *(Keyword fallback keeps search alive even while re-indexing.)*
- [ ] **3. Check Python Sidecar (Bojan):** Point `multimodal-service/` to VEZILKA's `PaddleOCR` + voice endpoints.
- [ ] **4. Restart & Smoke Test:** Run `npm run dev`, test a Macedonian question containing a fake 13-digit EMBG (`0101000456789`), and verify the `[ЕМБГ_ЗАШТИТЕН]` shield, citations, and server timing log.
