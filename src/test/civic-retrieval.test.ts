import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import catalog from "../../data/services.json";

const mocks = vi.hoisted(() => ({
  embed: vi.fn(),
  chat: vi.fn(),
  rpc: vi.fn(),
  MockAPIError: class extends Error {
    status: number;
    constructor(status: number, message = "API error") {
      super(message);
      this.status = status;
    }
  },
}));
vi.mock("openai", () => ({
  default: class {
    embeddings = { create: mocks.embed };
    chat = { completions: { create: mocks.chat } };
  },
  APIError: mocks.MockAPIError,
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc: mocks.rpc }) }));
import {
  EMBED_MODEL,
  FALLBACK_MODEL,
  RESEARCH_MODEL,
  VERIFY_MODEL,
  createDraftCompletion,
  embedTexts,
  getVerificationReasons,
  parseLLMJson,
  searchDocuments,
  selectPromptDocs,
  verifyDraftAnswer,
  validateRestrictedImage,
  type DraftAnswer,
} from "../lib/civic-ai.functions";

beforeEach(() => {
  vi.stubEnv("LLM_API_KEY", "test-key");
  mocks.embed.mockReset();
  mocks.chat.mockReset();
  mocks.rpc.mockReset().mockResolvedValue({ data: [{ title: "Имотен лист" }], error: null });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("Official service catalog", () => {
  it("contains 40 distinct real services within the requested 30–50 range", () => {
    expect(catalog.length).toBe(40);
    expect(catalog.length).toBeGreaterThanOrEqual(30);
    expect(catalog.length).toBeLessThanOrEqual(50);
    expect(new Set(catalog.map((d) => d.source_url)).size).toBe(40);
    for (const document of catalog) {
      expect(new URL(document.source_url).hostname).toBe("uslugi.gov.mk");
      expect(new URL(document.source_url).pathname).toMatch(/^\/service\/.+-\d+$/);
      expect(document.content.length).toBeGreaterThan(200);
    }
  });
});

describe("Hybrid retrieval", () => {
  it("passes a real-shaped semantic vector and the question to hybrid search", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const embedding = Array.from({ length: 768 }, (_, i) => (i + 1) / 768);
    mocks.embed.mockResolvedValue({ data: [{ index: 0, embedding }] });
    await searchDocuments("Кој е сопственик на станот?");
    expect(mocks.embed).toHaveBeenCalledWith(
      { model: EMBED_MODEL, input: "Кој е сопственик на станот?", dimensions: 768 },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(timeout).toHaveBeenCalledWith(1200);
    expect(mocks.rpc).toHaveBeenCalledWith("hybrid_search_documents", { query: "Кој е сопственик на станот?", query_embedding: JSON.stringify(embedding), match_count: 6 });
  });

  it("parses JSON wrapped in a language-tagged markdown fence", () => {
    expect(parseLLMJson<{ summary: string }>('```json\n{"summary":"Одговор"}\n```')).toEqual({
      summary: "Одговор",
    });
  });

  it("falls back to keyword-only retrieval on an embedding outage", async () => {
    mocks.embed.mockRejectedValue(new Error("Unavailable"));
    const result = await searchDocuments("пасош");
    expect(mocks.rpc).toHaveBeenCalledWith("hybrid_search_documents", { query: "пасош", match_count: 6 });
    expect(result[0]?.title).toBe("Имотен лист");
  });

  it("rejects malformed vectors and preserves batch order", async () => {
    mocks.embed.mockResolvedValueOnce({ data: [{ index: 0, embedding: [1, 2] }] });
    await expect(embedTexts("пасош")).rejects.toThrow("Invalid embedding response");
    const first = Array.from({ length: 768 }, () => 0.1);
    const second = Array.from({ length: 768 }, () => 0.2);
    mocks.embed.mockResolvedValueOnce({ data: [{ index: 1, embedding: second }, { index: 0, embedding: first }] });
    expect(await embedTexts(["пасош", "имот"])).toEqual([first, second]);
  });

  it("handles Google proto3 responses where index: 0 is omitted", async () => {
    const first = Array.from({ length: 768 }, () => 0.4);
    const second = Array.from({ length: 768 }, () => 0.5);
    mocks.embed.mockResolvedValueOnce({ data: [{ embedding: first }] });
    expect(await embedTexts("proto3-single")).toEqual([first]);

    mocks.embed.mockResolvedValueOnce({
      data: [{ index: 1, embedding: second }, { embedding: first }],
    });
    expect(await embedTexts(["proto3-batch-0", "proto3-batch-1"])).toEqual([first, second]);
  });

  it("caches repeated text and evicts entries after 200 unique embeddings", async () => {
    const texts = Array.from({ length: 201 }, (_, i) => `embedding cache test ${i}`);
    const embedding = Array.from({ length: 768 }, () => 0.3);
    mocks.embed.mockImplementation(async (request: { input: string | string[] }) => {
      const inputs = typeof request.input === "string" ? [request.input] : request.input;
      return { data: inputs.map((_, index) => ({ index, embedding })) };
    });

    await embedTexts(texts.slice(0, 200));
    await embedTexts(texts[0]!);
    expect(mocks.embed).toHaveBeenCalledTimes(1);

    await embedTexts(texts.slice(200));
    await embedTexts(texts[0]!);
    expect(mocks.embed).toHaveBeenCalledTimes(3);
  });
});

describe("Conditional Audit-Only RVF", () => {
  const cleanDraft: DraftAnswer = {
    summary: "Имотен лист може да се извади електронски или на шалтер.",
    explanation: "Услугата ја обезбедува Агенцијата за катастар на недвижности.",
    required_documents: ["Барање за имотен лист"],
    eligibility: [],
    steps: ["Поднесете барање преку порталот или на шалтер."],
    source_numbers: [1],
    suggested_life_event_id: null,
  };

  it("uses fast_path for single-service lookups (including licni-dokumenti)", () => {
    expect(getVerificationReasons([{ rank: 0.088 }], cleanDraft)).toEqual([]);
    expect(
      getVerificationReasons([{ rank: 0.088 }], {
        ...cleanDraft,
        explanation: "Таксата изнесува 310 ден. и рокот е 15 дена.",
        suggested_life_event_id: "licni-dokumenti",
      }),
    ).toEqual([]);
  });

  it("trims prompt docs to top 3 when #1 rank >= 0.07 and keeps all docs otherwise", () => {
    const sixDocs = [0.09, 0.06, 0.05, 0.04, 0.03, 0.02].map((rank, i) => ({ id: i, rank }));
    expect(selectPromptDocs(sixDocs)).toHaveLength(3);

    const broadDocs = [0.04, 0.03, 0.02, 0.01].map((rank, i) => ({ id: i, rank }));
    expect(selectPromptDocs(broadDocs)).toHaveLength(4);
  });

  it("triggers verification only on missing sources, multi-institution events, or uncited requirements", () => {
    expect(getVerificationReasons([], { ...cleanDraft, required_documents: [] })).toEqual([
      "no_sources",
    ]);

    expect(
      getVerificationReasons([{ rank: 0.09 }], {
        ...cleanDraft,
        source_numbers: [],
      }),
    ).toEqual(["uncited_requirements"]);

    expect(
      getVerificationReasons([{ rank: 0.09 }], {
        ...cleanDraft,
        suggested_life_event_id: "nov-biznis",
      }),
    ).toEqual(["multi_institution_event"]);

    expect(
      getVerificationReasons([{ rank: 0.09 }], {
        ...cleanDraft,
        suggested_life_event_id: "novorodence",
      }),
    ).toEqual(["multi_institution_event"]);
  });

  it("keeps Pass 1 untouched when VERIFY_MODEL confirms the draft is grounded", async () => {
    mocks.chat.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ grounded: true, issues: [], corrected: null }) } }],
    });

    const result = await verifyDraftAnswer({
      question: "Како да отворам ДООЕЛ?",
      sourcesText: "[1] Основање ДООЕЛ (ЦРРСМ)\nУпис за 4 часа.",
      draft: cleanDraft,
      reasons: ["multi_institution_event"],
    });

    expect(mocks.chat).toHaveBeenCalledWith(
      expect.objectContaining({ model: VERIFY_MODEL }),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(result).toEqual({ draft: cleanDraft, status: "verified", issues: [] });
  });

  it("applies the corrected draft and reports issues when VERIFY_MODEL catches an unsupported claim", async () => {
    const fixedDraft: DraftAnswer = {
      ...cleanDraft,
      explanation: "Таксата е 310 ден. според официјалниот извор.",
    };
    mocks.chat.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              grounded: false,
              issues: ["Отстранета е непотврдена такса од 900 ден."],
              corrected: fixedDraft,
            }),
          },
        },
      ],
    });

    const result = await verifyDraftAnswer({
      question: "Колку чини лична карта?",
      sourcesText: "[1] Лична карта (МВР)\nТакса 310 ден.",
      draft: { ...cleanDraft, explanation: "Таксата е 900 ден." },
      reasons: ["uncited_requirements"],
    });

    expect(result).toEqual({
      draft: fixedDraft,
      status: "corrected",
      issues: ["Отстранета е непотврдена такса од 900 ден."],
    });
  });

  it("falls back to FALLBACK_MODEL on 503 high demand without retrying the overloaded model", async () => {
    vi.stubEnv("RESEARCH_MODEL", "primary-test-model");
    vi.stubEnv("VERIFY_MODEL", "verify-test-model");
    vi.stubEnv("FALLBACK_MODEL", "fallback-test-model");
    vi.resetModules();
    const fresh = await import("../lib/civic-ai.functions");
    mocks.chat
      .mockRejectedValueOnce(new mocks.MockAPIError(503, "High demand"))
      .mockResolvedValueOnce({ choices: [{ message: { content: '{"summary":"OK"}' } }] });

    const { response, usedModel } = await fresh.createDraftCompletion([
      { role: "user", content: "Тест" },
    ]);
    expect(response.choices[0]?.message.content).toBe('{"summary":"OK"}');
    expect(usedModel).toBe(fresh.FALLBACK_MODEL);
    expect(mocks.chat).toHaveBeenCalledTimes(2);
    const expectedThinking = (model: string | undefined) => (process.env["LLM_BASE_URL"] ?? "https://generativelanguage.googleapis.com/v1beta/openai/").includes("googleapis.com")
      ? { google: { thinking_config: { thinking_level: model?.includes("flash-lite") ? "minimal" : "low" } } }
      : { chat_template_kwargs: { enable_thinking: false } };
    expect(mocks.chat).toHaveBeenNthCalledWith(1, expect.objectContaining({ model: fresh.RESEARCH_MODEL, extra_body: expectedThinking(fresh.RESEARCH_MODEL) }), expect.objectContaining({ signal: expect.any(AbortSignal) }));
    expect(mocks.chat).toHaveBeenNthCalledWith(2, expect.objectContaining({ model: fresh.FALLBACK_MODEL, extra_body: expectedThinking(fresh.FALLBACK_MODEL) }), expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });
});

describe("Chat never hangs", () => {
  it("tries the fallback model when the first one times out", async () => {
    vi.stubEnv("RESEARCH_MODEL", "slow-test-model");
    vi.stubEnv("VERIFY_MODEL", "verify-test-model");
    vi.stubEnv("FALLBACK_MODEL", "fallback-test-model");
    vi.resetModules();
    const fresh = await import("../lib/civic-ai.functions");
    mocks.chat
      .mockRejectedValueOnce(Object.assign(new Error("timed out"), { name: "TimeoutError" }))
      .mockResolvedValueOnce({ choices: [{ message: { content: '{"summary":"OK"}' } }] });
    const { usedModel } = await fresh.createDraftCompletion([{ role: "user", content: "Тест" }]);
    expect(usedModel).toBe("fallback-test-model");
  });
});

describe("Restricted image privacy gate", () => {
  it("rejects uploads without explicit non-personal confirmation", () => {
    expect(() => validateRestrictedImage({ confirmedNonPersonal: false, image: "data:image/png;base64,YQ==" })).toThrow();
    expect(validateRestrictedImage({ confirmedNonPersonal: true, image: "data:image/png;base64,YQ==" }).confirmedNonPersonal).toBe(true);
  });
  it("rejects URLs, unsupported formats and oversized image payloads", () => {
    for (const image of ["https://example.org/private.png", "data:application/pdf;base64,YQ==", "data:image/png;base64," + "a".repeat(4_200_001)]) expect(() => validateRestrictedImage({ confirmedNonPersonal: true, image })).toThrow();
  });
});
