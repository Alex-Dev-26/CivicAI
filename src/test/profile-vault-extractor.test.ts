import { describe, expect, it } from "vitest";
import { extractCitizenFieldsFromMessage } from "@/lib/profile-extractor";
import { decryptProfilePayload, encryptProfilePayload } from "@/lib/profile-vault";
import { sanitizeCitizenText } from "@/lib/privacy";

describe("Browser-only Citizen Profile Extractor & AES-256-GCM Vault", () => {
  it("extracts Macedonian personal info locally while sanitizeCitizenText still redacts EMBG for AI", () => {
    const raw =
      "Здраво, се викам Марко Петровски, мојот ЕМБГ е 1205994450019, живеам на ул. Партизанска 15, општина Карпош, тел +389 70 234 567, е-пошта marko@primer.mk.";

    const extracted = extractCitizenFieldsFromMessage(raw);
    expect(extracted.fields.fullName).toBe("Марко Петровски");
    expect(extracted.fields.firstName).toBe("Марко");
    expect(extracted.fields.lastName).toBe("Петровски");
    expect(extracted.fields.embg).toBe("1205994450019");
    expect(extracted.fields.municipality).toBe("Карпош");
    expect(extracted.fields.phone).toBe("+389 70 234 567");
    expect(extracted.fields.email).toBe("marko@primer.mk");

    const embgChip = extracted.chips.find((c) => c.key === "embg");
    expect(embgChip?.displayValue).toBe("1205•••••••19");

    // Meanwhile, what goes to the LLM is strictly redacted:
    const sentToAi = sanitizeCitizenText(raw);
    expect(sentToAi).not.toContain("1205994450019");
    expect(sentToAi).toContain("[ЕМБГ_ЗАШТИТЕН]");
  });

  it("encrypts profile payload with AES-256-GCM so zero plaintext appears in ciphertext and decrypts only with the right secret", async () => {
    const payload = {
      fullName: "Марко Петровски",
      embg: "1205994450019",
      address: "Ул. Орце Николов 118",
    };

    const envelope = await encryptProfilePayload(payload, "moj-pin-2026");
    expect(envelope.ciphertext).not.toContain("Марко");
    expect(envelope.ciphertext).not.toContain("1205994450019");
    expect(envelope.iv.length).toBeGreaterThan(8);
    expect(envelope.salt.length).toBeGreaterThan(8);

    const decrypted = await decryptProfilePayload(envelope, "moj-pin-2026");
    expect(decrypted).toEqual(payload);

    await expect(decryptProfilePayload(envelope, "pogresen-pin")).rejects.toThrow();
  });
});
