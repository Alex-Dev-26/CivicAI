import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EMBG_MASK, sanitizeChatHistory, sanitizeCitizenText } from "@/lib/privacy";

const calls = vi.hoisted(() => ({ embed: vi.fn(), chat: vi.fn(), rpc: vi.fn() }));
vi.mock("openai", () => ({
  default: class {
    embeddings = { create: calls.embed };
    chat = { completions: { create: calls.chat } };
  },
  APIError: class extends Error {},
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc: calls.rpc }) }));
import { EMBED_MODEL, searchDocuments, validateCivicInput } from "@/lib/civic-ai.functions";

beforeEach(() => {
  vi.stubEnv("LLM_API_KEY", "test-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("EMBG privacy boundary", () => {
  it("masks every 13-digit EMBG while leaving other text intact", () => {
    expect(sanitizeCitizenText("Мојот ЕМБГ е 0101000456789, детето: 0202000123456."))
      .toBe(`Мојот ЕМБГ е ${EMBG_MASK}, детето: ${EMBG_MASK}.`);
    expect(sanitizeCitizenText("Број 123456 и 12345678901234")).toBe("Број 123456 и 12345678901234");
  });

  it("masks both user and assistant history without modifying the caller's history", () => {
    const history = [{ role: "user", content: "0101000456789" }, { role: "assistant", content: "ЕМБГ: 0202000123456" }];
    expect(sanitizeChatHistory(history).map((turn) => turn.content)).toEqual([EMBG_MASK, `ЕМБГ: ${EMBG_MASK}`]);
    expect(history[0]?.content).toBe("0101000456789");
  });

  it("protects a direct server caller's question and history before any AI work", () => {
    const input = validateCivicInput({ question: "Помош за 0101000456789", history: [{ role: "user", content: "0202000123456" }] });
    expect(input.question).toBe(`Помош за ${EMBG_MASK}`);
    expect(input.history[0]?.content).toBe(EMBG_MASK);
  });

  it("never sends an unmasked EMBG into query embedding or keyword retrieval", async () => {
    calls.embed.mockResolvedValue({ data: [{ index: 0, embedding: Array(768).fill(0.1) }] });
    calls.rpc.mockResolvedValue({ data: [], error: null });
    await searchDocuments("Осигурување 0101000456789");
    expect(calls.embed).toHaveBeenCalledWith(
      { model: EMBED_MODEL, input: `Осигурување ${EMBG_MASK}`, dimensions: 768 },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(calls.rpc).toHaveBeenCalledWith("hybrid_search_documents", expect.objectContaining({ query: `Осигурување ${EMBG_MASK}` }));
  });

  it("masks EMBG before truncating history at the 2000-character boundary", () => {
    const input = validateCivicInput({ question: "Помош", history: [{ role: "user", content: "а".repeat(1995) + " 0101000456789" }] });
    expect(input.history[0]?.content).not.toContain("0101");
    expect(input.history[0]?.content.length).toBe(2000);
  });
});