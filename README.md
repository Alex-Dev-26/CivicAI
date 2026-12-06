# CivicAI 🇲🇰

**CivicAI** is a Macedonian-language AI assistant that helps citizens of North Macedonia navigate government services and life events—built for **AJ HACK – VEZILKA (Dec 12–13, 2026)**.

Ask a question in Macedonian (e.g., *„Како да основам ДООЕЛ?“*) and CivicAI searches official `uslugi.gov.mk` records, answers with verified links, hides any 13-digit EMBG before it leaves the browser, and helps you prepare printable checklists and draft forms for major life events (**Newborn**, **Starting a Business**, **Personal Documents**).

> **New to the project?** Read this page first (2 mins), then open **[`TEAM.md`](./TEAM.md)** for your tasks and Git commands.  
> **Using Copilot / Cursor / Antigravity?** All strict technical specs and database rules live in **[`AGENTS.md`](./AGENTS.md)**.

---

## How Everything Fits Together (The Mental Model)

CivicAI is one web app with four simple parts:

```text
1. Browser (React UI)            You type a question -> any 13-digit EMBG is hidden ([ЕМБГ_ЗАШТИТЕН])
         │
         ▼
2. Server Function               src/lib/civic-ai.functions.ts (runs safely on the server; holds secret API keys)
         │
         ├──► 3. Shared Database Supabase PostgreSQL finds the top 6 official uslugi.gov.mk excerpts
         │
         └──► 4. AI Models       OpenAI-compatible API reads those 6 excerpts and returns structured JSON + citations
```

- **Zero-PII Citizen Wallet:** In the **Животни настани** (Life Events) screen, personal details stay **only in your browser's temporary memory** to fill printable A4 / HTML drafts. Nothing in the wallet is ever sent to the database or AI.
- **Multimodal Add-on (Python):** A separate small Python service (`multimodal-service/`) handles scanning Macedonian Cyrillic documents (OCR) and voice (ASR/TTS), and sends plain text back to the chat box.

---

## Tech Stack (Plain English)

| Part | What We Use | Why |
| --- | --- | --- |
| **Website & Server** | **TanStack Start** (React + TypeScript + Vite + Tailwind CSS) | One codebase for both the frontend UI (`src/components/`) and secret server logic (`src/lib/civic-ai.functions.ts`). |
| **Shared Database** | **Supabase** (PostgreSQL + `pgvector`) | Stores 40 official `uslugi.gov.mk` service excerpts and searches them by both keywords and meaning. All 3 teammates share one database. |
| **AI Brain (LLMs)** | **OpenAI SDK (`openai`)** configured via `.env` | Lets us plug in **any** OpenAI-compatible AI provider just by changing 5 lines in `.env`—no code rewrite needed. |
| **OCR & Voice Sidecar** | **Python + FastAPI** (`multimodal-service/`) | Runs VEZILKA's Python models (`PaddleOCR`, `Whisper`/`Moonshine`/`OmniVoice`) without cluttering the TypeScript app. |
| **Automated Tests** | **Vitest** | Checks privacy masking, search fallback, and batch forms in seconds before we merge code. |

---

## Which AI Models We Use & How They Connect

Every text and embedding call goes through the standard `openai` SDK inside [`src/lib/civic-ai.functions.ts`](./src/lib/civic-ai.functions.ts) using 5 variables in your `.env` file:

| `.env` Variable | Job | Today (Free Dev Tier: Google AI Studio) | Dec 12 Hackathon (VEZILKA GPUs) |
| --- | --- | --- | --- |
| `LLM_BASE_URL` | Where requests go | `https://generativelanguage.googleapis.com/v1beta/openai/` | VEZILKA OpenAI-compatible GPU URL |
| `LLM_API_KEY` | Secret API key | Your free Google AI Studio key | Hackathon GPU key |
| `RESEARCH_MODEL` | Writes the answer | `gemini-3.8-flash` | `Qwen/Qwen3.8-27B-FP8` |
| `VERIFY_MODEL` | Double-checks facts (RVF) | `gemini-4-hydrogen` | `google/gemma-4-31B-it` |
| `EMBED_MODEL` | Turns text into 768 numbers for search | `gemini-embedding-2` | `google/embeddinggemma-2` |

Because we use the OpenAI-compatible SDK, switching from Google AI Studio to VEZILKA on **December 12** takes **30 seconds**—just edit `.env` and restart the server.

---

## Quick Start (Run Locally in 2 Minutes)

**Prerequisites:** Node.js `20+` and `npm`.

1. **Clone & install packages:**
   ```bash
   git clone <repository-url>
   cd CivicAI
   npm install
   ```
2. **Create your local `.env` file** (never commit `.env`!):
   ```bash
   # Mac / Linux / Git Bash
   cp .env.example .env

   # Windows PowerShell
   Copy-Item .env.example .env
   ```
   Open `.env` and paste the shared Supabase keys + dev API key from our private team chat.
3. **Start the app:**
   ```bash
   npm run dev
   ```
4. **Before you push code, always run:**
   ```bash
   npm test -- --run
   npm run build
   ```

---

## Key Folders (Where to Look)

- `src/components/Chat.tsx` — Chat UI and live EMBG privacy notice.
- `src/components/LifeEventWorkspace.tsx` — Life-event checklist, local citizen wallet, print/HTML export.
- `src/lib/civic-ai.functions.ts` — Server function: database search + AI model calls + citations.
- `src/lib/privacy.ts` — 13-digit EMBG masking (`[ЕМБГ_ЗАШТИТЕН]`).
- `src/lib/life-events.ts` & `src/lib/life-event-forms.ts` — Life-event steps and batch form builder.
- `multimodal-service/` & `src/lib/multimodal-client.ts` — Python OCR/voice sidecar and its TypeScript bridge *(on `feat/vezilka-multimodal`)*.
- `data/services.json` & `scripts/catalog.ts` — The 40 verified `uslugi.gov.mk` documents and offline indexer.
- `src/test/` — Automated test suite.
