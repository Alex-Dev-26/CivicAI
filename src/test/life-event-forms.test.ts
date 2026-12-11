import { describe, expect, it } from "vitest";
import { CITIZEN_FIELDS, LIFE_EVENTS, getLifeEvent } from "@/lib/life-events";
import { buildFormsHtml, prepareLifeEventForms, validateWallet, type CitizenWallet } from "@/lib/life-event-forms";
import {
  DEFAULT_BUSINESS_PROFILE,
  prepareTailoredBusinessForms,
  validateBusinessWizardWallet,
} from "@/lib/business-wizard";
import {
  buildOfficialDocumentsHtml,
  compileRequiredBusinessDocuments,
  getDocumentCompletionStats,
} from "@/lib/business-documents";
import { buildSectorPreviewProfile } from "@/lib/citizen-profile";

export function sampleWallet(): CitizenWallet {
  return { fullName: "Тест Граѓанин", embg: "0101000456789", address: "Тест улица 1", municipality: "Скопје", phone: "+38970123456", childName: "Тест Дете", childBirthDate: "2026-12-01", childBirthPlace: "Скопје", companyName: "Тест ДООЕЛ", companyAddress: "Тест улица 2", activity: "Услуги" };
}

describe("Life-event catalog", () => {
  it("contains exactly the three requested event IDs", () => {
    expect(LIFE_EVENTS.map((event) => event.id)).toEqual(["novorodence", "nov-biznis", "licni-dokumenti"]);
    expect(getLifeEvent("invented-event")).toBeUndefined();
  });
  it("includes the core newborn institutions (UVMK, MVR, FZO and social work)", () => {
    expect(getLifeEvent("novorodence")?.ordered_steps.map((step) => step.institution.split(" — ")[0])).toEqual(
      expect.arrayContaining(["УВМК", "МВР", "ФЗО", "МТСП / надлежен Центар за социјална работа"]),
    );
  });
  it("includes core company registration, tax, health and pension steps", () => {
    expect(getLifeEvent("nov-biznis")?.ordered_steps.map((step) => step.institution.split(" — ")[0])).toEqual(
      expect.arrayContaining(["ЦРРСМ", "УЈП", "ФЗО", "ПИОМ"]),
    );
  });
  it("bundles identity card, passport and driving licence renewals", () => {
    expect(getLifeEvent("licni-dokumenti")?.ordered_steps.map((step) => step.id)).toEqual(["renew-identity", "renew-passport", "renew-driving"]);
  });
});

describe("Local batch forms", () => {
  it.each(LIFE_EVENTS)("fills every institution's template for $id in one batch, retaining local EMBG", (event) => {
    const forms = prepareLifeEventForms(event, sampleWallet(), new Date("2026-12-03T12:00:00Z"));
    expect(forms).toHaveLength(event.ordered_steps.length);
    expect(forms.map((form) => form.stepId)).toEqual(event.ordered_steps.map((step) => step.id));
    for (const form of forms) {
      expect(form.fields.find((field) => field.label === "ЕМБГ")?.value).toBe("0101000456789");
      expect(form.fields.find((field) => field.label === "Име и презиме")?.value).toBe("Тест Граѓанин");
      expect(form.requestText.length).toBeGreaterThan(30);
      expect(form.date).toBe("03.12.2026");
    }
    const defined = new Set([...CITIZEN_FIELDS, ...event.fields].map((field) => field.id));
    for (const step of event.ordered_steps) for (const id of step.form_template.fields) expect(defined.has(id)).toBe(true);
  });
  it("blocks empty required fields and rejects an EMBG that is not exactly 13 digits", () => {
    const event = getLifeEvent("novorodence");
    if (!event) throw new Error("Missing newborn event");
    expect(validateWallet(event, { ...sampleWallet(), embg: "123", childName: "" })).toEqual({ embg: "Внесете точно 13 цифри.", childName: "Ова поле е задолжително за подготовката." });
    expect(() => prepareLifeEventForms(event, {})).toThrow();
  });
  it("escapes citizen input in a complete offline HTML bundle", () => {
    const event = getLifeEvent("nov-biznis");
    if (!event) throw new Error("Missing business event");
    const forms = prepareLifeEventForms(event, { ...sampleWallet(), companyName: '<script>alert("x")</script>' });
    const html = buildFormsHtml(event, forms);
    expect(html.match(/<article>/g)).toHaveLength(event.ordered_steps.length);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    expect(html).toContain("0101000456789");
  });

  it("tailors business paperwork across TP, DOOEL, and DOO (including optional VAT)", () => {
    const tpResult = prepareTailoredBusinessForms(
      { ...DEFAULT_BUSINESS_PROFILE, entityType: "tp" },
      sampleWallet(),
    );
    expect(tpResult.forms).toHaveLength(4);
    expect(tpResult.forms[0]?.title).toContain("Трговец поединец (ТП)");

    const dooMissingPartners = validateBusinessWizardWallet(
      { ...DEFAULT_BUSINESS_PROFILE, entityType: "doo" },
      sampleWallet(),
    );
    expect(dooMissingPartners["coFounders"]).toBeDefined();

    const dooWithVat = prepareTailoredBusinessForms(
      { ...DEFAULT_BUSINESS_PROFILE, entityType: "doo", vatPlan: "voluntary-vat" },
      { ...sampleWallet(), coFounders: "Партнер 1 (50%), Партнер 2 (50%)" },
    );
    expect(dooWithVat.forms).toHaveLength(5);
    expect(dooWithVat.forms[0]?.title).toContain("ДОО");
    expect(dooWithVat.forms.some((f) => f.stepId === "company-vat")).toBe(true);
  });

  it("compiles all 6 official Macedonian HTML+CSS forms, auto-adds AHV for bakery, and escapes HTML", () => {
    const bakeryDocs = compileRequiredBusinessDocuments({
      entityType: "dooel",
      sector: "bakery-food",
      includeVat: true,
      includeAmendmentForm: false,
    });
    expect(bakeryDocs.map((d) => d.id)).toEqual([
      "obrazec-po",
      "osnovacki-akt",
      "ujp-rdo",
      "ddv-01",
      "ahv-hrana",
    ]);

    const itDocs = compileRequiredBusinessDocuments({
      entityType: "dooel",
      sector: "it-services",
      includeVat: true,
      includeAmendmentForm: true,
    });
    expect(itDocs.map((d) => d.id)).toEqual([
      "obrazec-po",
      "osnovacki-akt",
      "ujp-rdo",
      "ddv-01",
      "obrazec-pp",
    ]);

    const preview = buildSectorPreviewProfile("bakery-food", {
      fullName: "Марко Петровски",
      embg: "1205994450019",
      address: "Бул. Партизански одреди 42",
      city: "Скопје",
      municipality: "Карпош",
      phone: "+38970234567",
      email: "marko@primer.mk",
      companyName: "ЗЛАТНО КЛАСЈЕ",
    });
    const statsBefore = getDocumentCompletionStats(bakeryDocs[0]!, {}, preview);
    expect(statsBefore.filledCount).toBe(0);
    expect(statsBefore.ghostPreviewCount).toBeGreaterThan(10);

    const allSix = compileRequiredBusinessDocuments({
      entityType: "doo",
      sector: "bakery-food",
      includeVat: true,
      includeAmendmentForm: true,
    });
    expect(allSix).toHaveLength(6);

    const html = buildOfficialDocumentsHtml(
      allSix,
      {
        ...preview,
        companyName: '<script>alert("xss")</script>',
        activity: '<img src=x onerror="alert(1)">',
      },
      { entityType: "doo", sector: "bakery-food", includeVat: true, includeAmendmentForm: true },
      new Date("2026-12-12T10:00:00Z"),
    );
    expect(html.match(/<article class="sheet/g)).toHaveLength(6);
    expect(html).toContain("Образец ПО");
    expect(html).toContain("УЈП-РДО");
    expect(html).toContain("ДДВ-01");
    expect(html).toContain("ОБ 8.5-4.2-46в03");
    expect(html).toContain("Образец ПП");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;SCRIPT&gt;ALERT(&quot;XSS&quot;)&lt;/SCRIPT&gt;");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });
});