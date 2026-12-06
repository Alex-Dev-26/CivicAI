import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import catalog from "../../data/services.json";

const mocks = vi.hoisted(() => ({ embed: vi.fn(), chat: vi.fn(), rpc: vi.fn() }));
vi.mock("openai", () => ({
  default: class {
    embeddings = { create: mocks.embed };
    chat = { completions: { create: mocks.chat } };
  },
  APIError: class extends Error {},
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc: mocks.rpc }) }));
import { EMBED_MODEL, embedTexts, parseLLMJson, searchDocuments } from "../lib/civic-ai.functions";

beforeEach(() => {
  vi.stubEnv("LLM_API_KEY", "test-key");
  mocks.embed.mockReset();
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