import { describe, expect, it } from "vitest";
import { checkBusinessDocuments, parseAmount } from "@/lib/business-check";
import { compileRequiredBusinessDocuments } from "@/lib/business-documents";

const packet = (entityType: "dooel" | "doo" | "pdoo" | "tp") =>
  compileRequiredBusinessDocuments({ entityType, sector: "it-services", includeVat: false });

describe("business document check", () => {
  it("reads Macedonian amounts", () => {
    expect(parseAmount("5.000 евра")).toBe(5000);
    expect(parseAmount("10 000")).toBe(10000);
    expect(parseAmount("евра")).toBeNull();
  });

  it("reports empty fields, a short EMBG and low capital with the article", () => {
    const found = checkBusinessDocuments(packet("dooel"), "dooel", { embg: "123", capitalAmount: "4.000 евра" });
    expect(found.some((f) => f.fieldKey === "companyName" && f.message === "Полето е празно.")).toBe(true);
    expect(found.some((f) => f.fieldKey === "embg" && f.message.includes("13 цифри"))).toBe(true);
    expect(found.find((f) => f.fieldKey === "capitalAmount" && f.article)?.article?.number).toBe("172");
  });

  it("allows 1 euro for ПДОО", () => {
    const found = checkBusinessDocuments(packet("pdoo"), "pdoo", { capitalAmount: "1 евро" });
    expect(found.some((f) => f.fieldKey === "capitalAmount")).toBe(false);
  });

  it("checks ДОО contributions, their sum and the percentages", () => {
    const found = checkBusinessDocuments(packet("doo"), "doo", {
      capitalAmount: "5.000 евра",
      member1Contribution: "2.550 евра",
      member2Contribution: "2.000 евра",
      member1Percent: "60",
      member2Percent: "50",
    });
    const messages = found.map((f) => f.message).join(" ");
    expect(messages).toContain("делив со 100");
    expect(messages).toContain("не се еднакви");
    expect(messages).toContain("110%");
  });

  it("finds values that differ between documents", () => {
    const found = checkBusinessDocuments(packet("dooel"), "dooel", {
      foundingCapital: "5.000",
      capitalCurrency: "евра",
      capitalAmount: "6.000 евра",
      companyStreet: "Ул. Македонија",
      companyHouseNumber: "1",
      companyAddress: "Ул. Орце Николов бр. 2",
    });
    expect(found.some((f) => f.fieldKey === "capitalAmount" && f.message.includes("се разликува"))).toBe(true);
    expect(found.some((f) => f.fieldKey === "companyAddress" && f.message.includes("се разликува"))).toBe(true);
  });
});
