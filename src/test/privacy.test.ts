import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ACCOUNT_MASK, EMAIL_MASK, EMBG_MASK, PHONE_MASK,
  detectPersonalData, findInvalidEmbgs, isValidEmbg, sanitizeChatHistory, sanitizeCitizenText,
} from "@/lib/privacy";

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
// All numbers below are fake test data (checksum-valid where needed), not real people.
describe("Zero-PII shield: other personal data", () => {
  it("masks an ЕМБГ written with spaces or dashes", () => {
    expect(sanitizeCitizenText("ЕМБГ 0101 000 456 781 и 1505-995-450-125"))
      .toBe(`ЕМБГ ${EMBG_MASK} и ${EMBG_MASK}`);
  });

  it("masks Macedonian mobile and landline numbers in common formats", () => {
    for (const phone of ["070 123 456", "070/123-456", "+389 70 123 456", "0038970123456", "+38975123456", "02 312 3456"]) {
      expect(sanitizeCitizenText(`Јавете се на ${phone}.`)).toBe(`Јавете се на ${PHONE_MASK}.`);
    }
  });

  it("masks e-mail addresses, including Cyrillic ones", () => {
    expect(sanitizeCitizenText("Пишете на test.user@example.mk или ана@пошта.мкд"))
      .toBe(`Пишете на ${EMAIL_MASK} или ${EMAIL_MASK}`);
  });

  it("masks a 15-digit transaction account without mistaking it for an ЕМБГ or phone", () => {
    expect(sanitizeCitizenText("Сметка 300000000012345 / 210-0000000001-23"))
      .toBe(`Сметка ${ACCOUNT_MASK} / ${ACCOUNT_MASK}`);
  });

  it("leaves ordinary civic text untouched: fees, dates, deadlines, service numbers", () => {
    const text = "Таксата е 150 ден., рок 15 дена, роден 12.03.2026, услуга 5457, 2026-12-12.";
    expect(sanitizeCitizenText(text)).toBe(text);
    expect(detectPersonalData(text)).toEqual([]);
  });

  it("does not mistake an ЕМБГ that starts with 07 or 02 for a phone", () => {
    expect(detectPersonalData("0701990450123")).toEqual(["embg"]);
    expect(detectPersonalData("0207 985 450 123")).toEqual(["embg"]);
  });

  it("reports which kinds of personal data were found, for the shield badge", () => {
    expect(detectPersonalData("0101000456781, 070 123 456, a@b.mk").sort()).toEqual(["email", "embg", "phone"]);
  });
});

describe("ЕМБГ checksum (local typo hint only)", () => {
  it("accepts checksum-valid ЕМБГ, plain or spaced", () => {
    expect(isValidEmbg("0101000456781")).toBe(true);
    expect(isValidEmbg("1505 995 450 125")).toBe(true);
  });

  it("rejects wrong control digit, impossible dates and wrong length", () => {
    expect(isValidEmbg("0101000456789")).toBe(false);
    expect(isValidEmbg("3213000456781")).toBe(false);
    expect(isValidEmbg("010100045678")).toBe(false);
  });

  it("still masks an ЕМБГ with a typo, but flags it", () => {
    expect(sanitizeCitizenText("0101000456789")).toBe(EMBG_MASK);
    expect(findInvalidEmbgs("мој 0101000456789 и 0101000456781")).toEqual(["0101000456789"]);
  });
});
