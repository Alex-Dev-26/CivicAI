# AGENTS.md — Technical Reference & AI Coding Agent Rules for CivicAI

> **Mandatory Context for GitHub Copilot, Antigravity, Cursor, Claude Code, and Codex:**  
> `README.md` and `TEAM.md` are intentionally kept short and beginner-friendly for humans. **This file is the complete technical specification and rulebook.** Read and enforce every invariant here before planning or editing any file in **CivicAI** (AJ HACK – VEZILKA, Dec 12–13, 2026).

---

## 1. Verified Stack, Packages & Environment Contract

Verified from `package.json` and `.env.example`:

- **Framework & UI:** TanStack Start (`@tanstack/react-start` `1.168.61`, `@tanstack/react-router` `1.170.42`, `@tanstack/react-query` `^5.101.1`), React `^19.2.0`, TypeScript `^5.8.3`, Vite `8.1.7`, Tailwind CSS `^4.3.5`, Zod `^4.6.7`, Radix UI (`@radix-ui/react-*`), `lucide-react` `^0.575.0`, Nitro `3.0.260603-beta`.
- **Database:** Supabase PostgreSQL (`@supabase/supabase-js` `^2.119.2`) + `pgvector` (`extensions.vector(768)`) + PostgreSQL `tsvector` GIN index.
- **LLM & Embeddings:** Official OpenAI SDK (`openai` `^7.71.0`) configured via `.env` (never vendor-locked).
- **Testing & Tooling:** Vitest `^4.1.12`, `@testing-library/react` `^16.0.0`, `jsdom` `^20.0.3`, ESLint `^9.32.0`, Prettier `^3.7.3`.
- **npm Scripts (`package.json`):** `dev` (`vite dev`), `build` (`vite build`), `build:dev` (`vite build --mode development`), `preview` (`vite preview`), `test` (`vitest run`), `test:watch` (`vitest`), `lint` (`eslint .`), `format` (`prettier --write .`).
- **Environment Variables (`.env.example`):**
  - Server-only LLM/Embedding: `LLM_BASE_URL`, `LLM_API_KEY`, `RESEARCH_MODEL`, `VERIFY_MODEL`, `EMBED_MODEL`
  - Supabase: `SUPABASE_PROJECT_ID`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (admin/offline scripts only), `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
  - Opt-in live test flag: `CIVIC_LIVE_TESTS=true` (`src/test/civic-search.integration.test.ts`)

---

## 2. Architecture & Provider Lock-Out (STRICT)

1. **NO Lovable AI Gateway Code:**
   - **NEVER** reintroduce `LOVABLE_API_KEY`, Lovable AI gateway URLs, `@lovable.dev` AI SDK wrappers, or imports from `src/generated/ai-gateway/*`.
   - *(Note: `vite.config.ts` uses `@lovable.dev/vite-tanstack-config` strictly as the Vite/TanStack Start/Tailwind/Nitro build preset—do not duplicate Vite plugins already inside it, and never confuse it with an LLM gateway.)*
2. **OpenAI-Compatible SDK Only (`openai`):**
   - **ALL** chat completions and embeddings MUST go through the official `openai` SDK inside `src/lib/civic-ai.functions.ts`, configured dynamically via environment variables:
     - `LLM_BASE_URL` (Dev: `https://generativelanguage.googleapis.com/v1beta/openai/`; Dec 12 VEZILKA: vLLM/OpenAI-compatible GPU endpoint)
     - `LLM_API_KEY` (Server-only secret; **NEVER** prefix with `VITE_` or import into client bundles)
     - `RESEARCH_MODEL` (Dev `.env.example`: `gemini-3.8-flash`; VEZILKA: `Qwen/Qwen3.8-27B-FP8`)
     - `VERIFY_MODEL` (Dev `.env.example`: `gemini-3.1-flash-lite`; VEZILKA: `google/gemma-4-31B-it`)
     - `EMBED_MODEL` (Dev `.env.example`: `gemini-embedding-2`; VEZILKA: `google/embeddinggemma-2`)
   - **NEVER** hardcode API keys, endpoint URLs, or production model IDs directly inside call sites—always read from the module-level env constants.
3. **Single Server Function Boundary & End-to-End Request Pipeline (`src/lib/civic-ai.functions.ts`):**
   - Keep all server-side RAG, 2-pass Research & Verify Framework (RVF), JSON schema enforcement (`ANSWER_SCHEMA`), and citation resolution consolidated in `src/lib/civic-ai.functions.ts`.
   - **Verified Runtime Flow:**
     1. Client (`src/components/Chat.tsx`): live `/\b\d{13}\b/` EMBG check shows `ShieldCheck` notice; `send()` calls `sanitizeCitizenText()` + `sanitizeChatHistory()` before `useServerFn(askCivicAI)`.
     2. Server validation (`validateCivicInput()`): rejects empty questions or raw inputs `> 1000` chars, keeps last `6` turns, re-sanitizes EMBG **before** slicing each history turn to `2000` chars.
     3. Query embedding (`embedTexts()`): checks `embeddingCache` (200-entry FIFO `Map`); on miss calls `embeddings.create({ model: EMBED_MODEL, input, dimensions: 768 }, { signal: AbortSignal.timeout(1200) })` with `maxRetries: 0`; validates exact ordering, length `768`, and finite floats. On timeout/error, `searchDocuments()` logs a safe warning and falls back to keyword-only RPC.
     4. Hybrid retrieval (`searchDocuments()`): creates read-only Supabase client (handles opaque `sb_` publishable keys by removing `Bearer` JWT header and sending `apikey`), invokes `supabase.rpc("hybrid_search_documents", { query, match_count: 6, query_embedding? })`.
     5. Structured completion (`askCivicAI`): injects `SYSTEM_PROMPT` + history + numbered `[1]..[6]` `ИЗВОРИ` blocks, enforces strict `ANSWER_SCHEMA` JSON Schema (`temperature: 0.2`, minimal/disabled thinking), parses with `parseLLMJson()` (strips markdown fences).
     6. Citation resolution & telemetry: resolves integer `source_numbers` (`1..docs.length`, deduplicated) back into retrieved `docs[n - 1]` rows (**never** allow an LLM to emit raw URLs), validates `suggested_life_event_id` via `getLifeEvent()`, logs `[CivicAI Timing] embed=<ms>ms db=<ms>ms llm=<ms>ms total=<ms>ms`.
4. **Isolated Multimodal Sidecar:**
   - Python VEZILKA multimodal models (`PaddleOCR` for Macedonian Cyrillic OCR; `Whisper` / `Moonshine` / `OmniVoice` for voice) live strictly inside `multimodal-service/` as an isolated FastAPI microservice, called from TypeScript exclusively via `src/lib/multimodal-client.ts`.

---

## 3. Teammate Branch & File-Ownership Boundaries

**MANDATORY PRE-EDIT CHECK:** Before modifying any file, run `git branch --show-current`.
- **NEVER** commit or push directly to `main`, and **NEVER** rewrite published Git history (`git push --force`).
- If a task asks you to edit a file owned by **another teammate's branch**, **STOP and warn/ask the user** before making the edit.

### Branch Ownership Matrix

| Branch | Owner | Owned Files & Directories |
| --- | --- | --- |
| `feat/rvf-business` | **Alex** | `src/lib/civic-ai.functions.ts`, `src/lib/life-event-forms.ts`, `src/components/LifeEventWorkspace.tsx`, `scripts/catalog.ts`, `data/services.json`, `supabase/`, `drizzle/migrations/`, `src/test/civic-retrieval.test.ts`, `src/test/civic-search.integration.test.ts`, `src/test/life-event-forms.test.ts`, `src/test/life-event-workspace.test.tsx`, plus **ONLY** the `nov-biznis` (`ТП / ДООЕЛ`) and `licni-dokumenti` entries in `src/lib/life-events.ts` |
| `feat/newborn-privacy` | **Rudina** | `src/lib/privacy.ts`, `src/test/privacy.test.ts`, `src/components/PrivacyShieldBadge.tsx` *(if created)*, EMBG `ShieldCheck` indicator in `src/components/Chat.tsx`, plus **ONLY** the `novorodence` (Newborn) entry in `src/lib/life-events.ts` |
| `feat/vezilka-multimodal` | **Bojan** | `multimodal-service/**` (Python FastAPI OCR/ASR/TTS sidecar), `src/lib/multimodal-client.ts`, `src/test/multimodal-client.test.ts` *(if created)*, plus **ONLY** a minimal mic/upload trigger hook in `src/components/Chat.tsx` |

### Surgical Shared-File Rules
1. **`src/lib/life-events.ts`:**
   - Do **NOT** change exported types (`LifeEventId`, `WalletField`, `LifeEventStep`, `LifeEvent`), `CITIZEN_FIELDS`, or `getLifeEvent()` without explicit cross-team approval.
   - On `feat/newborn-privacy`, touch **only** the `id: "novorodence"` object and `child` fields.
   - On `feat/rvf-business`, touch **only** the `id: "nov-biznis"` / `id: "licni-dokumenti"` objects and `company` fields.
2. **`src/components/Chat.tsx`:**
   - Keep edits minimal (prefer importing small standalone components). Multimodal OCR/voice transcripts MUST pass into `input` / `send()` so `sanitizeCitizenText()` still redacts any 13-digit EMBG before calling `askCivicAI`.
3. **Read-Only Generated Files (NEVER EDIT BY HAND):**
   - `src/routeTree.gen.ts`
   - `src/integrations/supabase/*` (`types.ts`, `client.ts`, `client.server.ts`, `auth-*.ts`, `cron-auth.ts`, `previewAuthStorage.ts`)
   - `drizzle/schema.ts`
   - `src/generated/ai-gateway/*`

---

## 4. Shared Database Schema & Canonical Data Contract (CRITICAL)

All 3 teammates share a single live Supabase project (`project_id = "uxdpfnsvidpcokjvsbtk"` in `supabase/config.toml`) via `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.

### Strict Database Prohibitions
- **NEVER** invent new table names, rename/drop existing columns, or bypass `Database` types in `src/integrations/supabase/types.ts`.
- **NEVER** change `public.documents.embedding` from `extensions.vector(768)` (`dimensions: 768`).
- **NEVER** crawl external pages, insert/update rows in `public.documents`, or use `SUPABASE_SERVICE_ROLE_KEY` inside citizen-facing endpoints (`askCivicAI` is strictly read-only).
- **NEVER** read from or write to deprecated `public.catalog_imports` or call deprecated `public.search_documents`.
- **Schema Freeze:** Baseline migrations (`0000`–`0008`) live in `drizzle/migrations/`. Never alter live schema via dashboard; any approved schema update MUST be an additive SQL migration in `supabase/migrations/` synced with Alex (`feat/rvf-business`).

### Verified Table Contract: `public.documents`

| Column | SQL Type | TS Type (`types.ts`) | Constraints & Behavior |
| --- | --- | --- | --- |
| `id` | `uuid` | `string` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `title` | `text` | `string` | `NOT NULL` |
| `category` | `text` | `string` | `NOT NULL` |
| `source_name` | `text` | `string` | `NOT NULL` |
| `source_url` | `text` | `string` | `NOT NULL` (`https://uslugi.gov.mk/service/...`) |
| `content` | `text` | `string` | `NOT NULL` (`length > 200`) |
| `search_vector` | `tsvector` | `unknown` | `GENERATED ALWAYS AS (to_tsvector('simple', title \|\| ' ' \|\| content)) STORED` (GIN indexed via `documents_search_idx`) |
| `embedding` | `extensions.vector(768)` | `string \| null` | Nullable 768-dim vector; cleared automatically by trigger `invalidate_document_embedding` on `UPDATE OF title, content, category` |
| `embedding_model` | `text` | `string \| null` | Nullable model tag; cleared by `invalidate_document_embedding` trigger on content edits |
| `verified_at` | `timestamptz` | `string \| null` | Nullable check timestamp; cleared by `invalidate_document_embedding` trigger on content edits |
| `is_active` | `boolean` | `boolean` | `NOT NULL DEFAULT true` (RLS policy `"Anyone can read documents"` grants `SELECT` to `anon, authenticated`; write privileges revoked) |
| `created_at` | `timestamptz` | `string` | `NOT NULL DEFAULT now()` |

### Verified RPC Contract: `public.hybrid_search_documents`

```ts
// Exact RPC call contract in src/lib/civic-ai.functions.ts
supabase.rpc("hybrid_search_documents", {
  query: string,                 // Sanitized citizen query (EMBG masked)
  match_count?: number,          // App passes 6; SQL clamps LEAST(GREATEST(match_count, 1), 10)
  query_embedding?: string,      // Optional JSON.stringify(number[768]); omit for keyword-only fallback
});
// Returns: { id: string; title: string; category: string; source_name: string; source_url: string; content: string; rank: number }[]
```

- **Hybrid Ranking Formula (`drizzle/migrations/0006_semantic_paraphrase_priority.sql`):**
  - Lexical branch (`lexical`): lowercases `query`, splits on `[^а-яѓќѕљњџјa-z0-9]+`, keeps distinct 5-letter prefixes (`left(w, 5)`) for tokens `length >= 3` excluding Macedonian question stop-words, OR-matches against `search_vector` over `is_active = true`, top `20`.
  - Semantic branch (`semantic`): `is_active = true`, `1 - (embedding <=> query_embedding) >= 0.45`, matching `embedding_model` (note: migration `0006` currently filters `d.embedding_model = 'google/gemini-embedding-2'`; ship an additive SQL migration updating this check if re-indexing catalog with `google/embeddinggemma-2` on Dec 12), top `20`.
  - Weighted RRF (`fused`): `COALESCE(0.1 / (10 + l.pos), 0) + COALESCE(0.9 / (10 + s.pos), 0)` (`10%` lexical, `90%` semantic, `k = 10`).

---

### Canonical Data Templates (Mandatory for Business & Newborn Procedures)

#### A. Catalog Service JSON Entry (`data/services.json` → `scripts/catalog.ts`)
```json
{
  "title": "Service title from uslugi.gov.mk",
  "category": "Catalog category name",
  "source_name": "OFFICIAL INSTITUTION NAME",
  "source_url": "https://uslugi.gov.mk/service/<slug>-<numeric-id>",
  "content": "Verified portal excerpt (> 200 chars; never invent fees, deadlines, or thresholds)",
  "verified_at": "2026-11-24T01:37:00Z"
}
```
*(Note: `src/test/civic-retrieval.test.ts` asserts `catalog.length === 40` within `30..50` and unique `uslugi.gov.mk` `/service/.+-\d+` URLs. Offline indexing runs via `scripts/catalog.ts`, batching 5 documents per `embedTexts()` call and writing an atomic SQL import file.)*

#### B. Life-Event & Batch Form Contract (`src/lib/life-events.ts` & `src/lib/life-event-forms.ts`)
All procedures (`"novorodence"`, `"nov-biznis"`, `"licni-dokumenti"`) MUST conform to this exact schema:

```ts
export type LifeEventId = "novorodence" | "nov-biznis" | "licni-dokumenti";
export type WalletField = { id: string; label: string; required: boolean; type?: "date" | "tel" | "embg" };
export type LifeEventStep = {
  id: string;
  title: string;
  institution: string;          // Preserve "<SHORT> — <Full Name>" format tested in life-event-forms.test.ts
  required_documents: string[]; // Sourced items ONLY; [] when unconfirmed
  estimated_fee: string;        // Sourced fee or "Не е потврден износ — проверете кај институцијата."
  estimated_deadline: string;   // Sourced deadline or "Не е потврден рок — проверете кај институцијата."
  guidance: string;
  source_url: string;
  form_template: {
    title: string;
    fields: string[];           // Every ID MUST exist in CITIZEN_FIELDS or parent event.fields!
    request_text: string;       // Must be > 30 chars; framed strictly as a preparation draft, NOT an official form
  };
};
export type LifeEvent = {
  id: LifeEventId;              // Must match ANSWER_SCHEMA.properties.suggested_life_event_id.enum in civic-ai.functions.ts
  title: string;
  description: string;
  icon: LucideIcon;
  source_url: string;
  fields: WalletField[];
  ordered_steps: LifeEventStep[];
};
```
- `CITIZEN_FIELDS`: `fullName`, `embg` (`type: "embg"`), `address`, `municipality`, `phone` (`type: "tel"`).
- `validateWallet()` checks required fields, `/^\d{13}$/` for `embg`, `/^\+?[\d\s()-]{6,25}$/` for `tel`, and `YYYY-MM-DD` for `date`.
- `prepareLifeEventForms()` maps `ordered_steps` 1:1 into `PreparedForm[]` used identically by `<FormPreview />` (`window.print()`, `@media print` in `src/styles.css`) and `buildFormsHtml()`. Editing any wallet value MUST clear generated forms and reset review confirmation (`src/components/LifeEventWorkspace.tsx`).

---

## 5. Security & Zero-PII Privacy Invariants

1. **Mandatory EMBG Redaction (`src/lib/privacy.ts`):**
   - **NEVER** log, persist, or send raw 13-digit Macedonian EMBG numbers (`/\b\d{13}\b/g`) to any LLM, embedding API, or Supabase RPC query.
   - All user prompts and conversation history turns (both `user` and `assistant`) MUST pass through `sanitizeCitizenText()` and `sanitizeChatHistory()` (`EMBG_MASK = "[ЕМБГ_ЗАШТИТЕН]"`):
     - Client-side before calling `askCivicAI` (`src/components/Chat.tsx`).
     - Server-side inside `validateCivicInput()` **before** history turn truncation (`2000` chars) and again inside `searchDocuments()` (`src/lib/civic-ai.functions.ts`).
2. **Local-Only Citizen Wallet & Client-Side AES-256-GCM Profile Vault:**
   - Unauthenticated `CitizenWallet` values, step checkboxes, confirmation state, and `PreparedForm[]` in `src/components/LifeEventWorkspace.tsx` remain strictly in React `useState` memory—**NEVER** write plaintext citizen PII to `localStorage`, `sessionStorage`, cookies, Supabase, or AI calls.
   - Authenticated citizen profiles (`public.citizen_profiles` via additive migration `supabase/migrations/20261211173000_create_encrypted_citizen_profiles.sql` and `src/lib/profile-vault.ts`) MUST encrypt all fields client-side in the browser using Web Crypto `AES-256-GCM` (`PBKDF2` key derived in browser RAM) before storing `{ ciphertext, iv, salt }` under owner-only RLS (`auth.uid() = user_id`). Plaintext PII and decryption keys MUST NEVER be transmitted to Supabase or external LLMs.
   - Always escape citizen values with `escapeHtml()` inside `buildFormsHtml()` and `buildOfficialDocumentsHtml()` to prevent XSS in downloaded offline HTML bundles.
3. **Secret Hygiene:**
   - **NEVER** commit `.env`, API keys, or service-role tokens. Only `.env.example` with blank secret values may be tracked in Git.

---

## 6. Performance & Latency Invariants

When editing `src/lib/civic-ai.functions.ts` (including adding the 2-pass RVF verifier), you MUST preserve all five latency safeguards:

1. **Zero SDK Retries:** Keep `maxRetries: 0` on `new OpenAI({ apiKey, baseURL: LLM_BASE_URL, maxRetries: 0 })` so transient upstream stalls fail/fallback fast instead of hanging citizen requests.
2. **Disabled Thinking / Reasoning Overhead:** Keep `reasoning_effort: "none"` and disabled/minimal thinking token configs (e.g., `extra_body: { google: { thinking_config: { thinking_level: "minimal" } } }` / `enable_thinking: false` where supported by OpenAI-compatible/vLLM endpoints) so structured JSON generation responds with minimal TTFT.
3. **In-Memory Embedding Cache:** Preserve `embeddingCache` (`Map<string, number[]>`, `EMBEDDING_CACHE_MAX_SIZE = 200` with FIFO eviction) in `embedTexts()` so repeated/popular topic queries skip network embedding calls completely (`0ms`).
4. **`1200ms` Embedding Timeout & Keyword Fallback:** Keep `{ signal: AbortSignal.timeout(1200) }` on `embeddings.create()` and keep the `try / catch` fallback in `searchDocuments()` that calls `hybrid_search_documents` without `query_embedding` when embeddings time out or error.
5. **Server Timing Telemetry:** Keep `[CivicAI Timing]` logging (`embed`, `db`, `llm`, `total` in milliseconds) in the `askCivicAI` `finally` block (never include citizen text or PII in timing logs).

---

## 7. Definition of Done (Mandatory Verification Gate)

Every AI agent task MUST finish by running and verifying all three commands before reporting completion:

```bash
npm test -- --run
npm run build
git status
```

- `npm test -- --run` MUST pass with `0` failed tests across all 7 suites in `src/test/` (`app-routing.test.tsx`, `civic-retrieval.test.ts`, `civic-search.integration.test.ts`, `life-event-forms.test.ts`, `life-event-workspace.test.tsx`, `privacy.test.ts`, `topics.test.tsx`).
- `npm run build` MUST succeed with `0` TypeScript or Vite/Nitro bundling errors.
- `git status` MUST confirm `.env` is NOT tracked/staged and no files outside the active branch's ownership scope were unintentionally modified.
