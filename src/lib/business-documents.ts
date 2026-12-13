import { escapeHtml } from "@/lib/life-event-forms";
import type { BusinessEntityType } from "@/lib/business-wizard";
import type { BusinessSectorPresetId, CitizenProfileData } from "@/lib/citizen-profile";
import {
  LEGAL_TOKEN_MAP,
  foundingStatementTemplate,
  TEXT_B_IZJAVA_OSNOVAC_29_32,
  TEXT_C_IZJAVA_UPRAVITEL_32_183,
  TEXT_D_DOGOVOR_OSNOVANJE_DOO,
  withBusinessDefaults,
} from "@/lib/business-legal-texts";

export type OfficialDocumentId =
  | "obrazec-po"
  | "izjava-osnovanje"
  | "dogovor-osnovanje"
  | "izjava-osnovac-29-32"
  | "izjava-upravitel-32-183"
  | "izjava-tp-29"
  | "ddv-01"
  | "ahv-hrana";

export type OfficialDocumentTheme = "crm-crimson" | "legal-serif" | "ujp-teal" | "ahv-emerald";

export type OfficialDocumentSpec = {
  id: OfficialDocumentId;
  codeBadge: string;
  thumbnailLabel: string;
  shortTitle: string;
  officialTitle: string;
  institution: string;
  institutionShort: string;
  legalBasis: string;
  theme: OfficialDocumentTheme;
  sourceUrl: string;
  fields: (keyof CitizenProfileData)[];
};

export type BusinessCompilationConfig = {
  entityType: BusinessEntityType;
  sector: BusinessSectorPresetId;
  customSectorLabel?: string | undefined;
  includeVat: boolean;
};

export const SECTOR_PRESETS: {
  id: BusinessSectorPresetId;
  label: string;
  description: string;
  shortNoun: string;
  badge: string;
  includesFoodSafety: boolean;
}[] = [
  {
    id: "bakery-food",
    label: "Храна и угостителство",
    description: "пекара, маркет за храна, кафуле, ресторан",
    shortNoun: "пекара",
    badge: "пекара, маркет за храна, кафуле, ресторан",
    includesFoodSafety: true,
  },
  {
    id: "retail-trade",
    label: "Трговија",
    description: "продажба на непрехранбени производи",
    shortNoun: "продавница",
    badge: "продажба на непрехранбени производи",
    includesFoodSafety: false,
  },
  {
    id: "it-services",
    label: "ИТ и услуги",
    description: "софтвер, консалтинг и други услуги",
    shortNoun: "ИТ студио",
    badge: "софтвер, консалтинг и други услуги",
    includesFoodSafety: false,
  },
];

export function formatEntitySuffix(entityType: BusinessEntityType): string {
  if (entityType === "tp") return "ТП";
  if (entityType === "doo") return "ДОО";
  if (entityType === "pdoo") return "ПДОО";
  return "ДООЕЛ";
}

export function formatEntityFullName(entityType: BusinessEntityType): string {
  if (entityType === "tp") return "Трговец поединец";
  if (entityType === "doo") return "Друштво со ограничена одговорност";
  if (entityType === "pdoo") return "Поедноставено друштво со ограничена одговорност";
  return "Друштво со ограничена одговорност основано од едно лице";
}

export function getOfficialDocumentCatalog(
  entityType: BusinessEntityType,
): Record<OfficialDocumentId, OfficialDocumentSpec> {
  const entityShort = formatEntitySuffix(entityType);

  const poFields: (keyof CitizenProfileData)[] = [
    "lastName",
    "firstName",
    "embg",
    "phone",
    "street",
    "houseNumber",
    "city",
    "municipality",
    "companyName",
    "shortName",
    "companyMunicipality",
    "companyCity",
    "companyStreet",
    "companyHouseNumber",
    ...(entityType === "tp" ? [] : (["foundingCapital", "capitalCurrency"] as (keyof CitizenProfileData)[])),
    "occupation",
    "nkdCode",
    "activity",
    "bankName",
    "email",
    ...(entityType === "doo" ? (["coFounderName", "coFounderEmbg"] as (keyof CitizenProfileData)[]) : []),
  ];

  return {
    "obrazec-po": {
      id: "obrazec-po",
      codeBadge: "Образец ПО",
      thumbnailLabel: "Образец ПО",
      shortTitle: `Пријава за основање (${entityShort})`,
      officialTitle:
        "ПРИЈАВА ЗА УПИС НА ОСНОВАЊЕ НА СУБЈЕКТ ВО ТРГОВСКИОТ РЕГИСТАР И РЕГИСТАРОТ НА ДРУГИ ПРАВНИ ЛИЦА",
      institution: "ЦРРСМ — Централен регистар на Република Северна Македонија",
      institutionShort: "ЦРРСМ",
      legalBasis: "Едношалтерски систем · е-Регистрација (www.crm.com.mk)",
      theme: "crm-crimson",
      sourceUrl:
        "https://uslugi.gov.mk/service/osnovanje-na-drushtvo-so-ogranichena-odgovornost-od-edno-lice-dooel-5026",
      fields: poFields,
    },
    "izjava-osnovanje": {
      id: "izjava-osnovanje",
      codeBadge: "Изјава за основање",
      thumbnailLabel: "Изјава осн.",
      shortTitle: `Изјава за основање (${entityShort})`,
      officialTitle:
        entityType === "pdoo"
          ? "ИЗЈАВА ЗА ОСНОВАЊЕ НА ПОЕДНОСТАВЕНО ДРУШТВО СО ОГРАНИЧЕНА ОДГОВОРНОСТ (ПДОО)"
          : "ИЗЈАВА ЗА ОСНОВАЊЕ НА ДРУШТВО СО ОГРАНИЧЕНА ОДГОВОРНОСТ",
      institution: "Основачки акт — Закон за трговските друштва",
      institutionShort: "ЗТД",
      legalBasis:
        entityType === "pdoo"
          ? "Закон за трговските друштва"
          : "Закон за трговските друштва, член 170 став 3",
      theme: "legal-serif",
      sourceUrl: "https://www.crm.com.mk/mk/uslugi/izvrsham-upis-ili-zavrsham-obvrska/osnovaj-nov-subjekt",
      fields: [
        "fullName",
        "citizenship",
        "embg",
        "idCardNumber",
        "address",
        "companyName",
        "shortName",
        "companyAddress",
        "activity",
        "managerName",
        "managerCitizenship",
        "managerEmbg",
        "managerIdCard",
        "managerAddress",
        "companyCity",
      ],
    },
    "dogovor-osnovanje": {
      id: "dogovor-osnovanje",
      codeBadge: "Договор за основање",
      thumbnailLabel: "Договор ДОО",
      shortTitle: "Договор за основање на ДОО",
      officialTitle: "ДОГОВОР ЗА ОСНОВАЊЕ НА ДРУШТВО СО ОГРАНИЧЕНА ОДГОВОРНОСТ (ДОО)",
      institution: "Основачки акт — Закон за трговските друштва",
      institutionShort: "ЗТД",
      legalBasis: "Закон за трговските друштва",
      theme: "legal-serif",
      sourceUrl:
        "https://uslugi.gov.mk/service/Основање-на-Друштво-со-ограничена-одговорност-ДОО-5304",
      fields: [
        "companyName",
        "shortName",
        "companyNameLatin",
        "companyStreet",
        "companyHouseNumber",
        "fullName",
        "street",
        "houseNumber",
        "embg",
        "coFounderName",
        "coFounderStreet",
        "coFounderHouseNumber",
        "coFounderEmbg",
        "activity",
        "managerName",
        "managerStreet",
        "managerHouseNumber",
        "managerEmbg",
        "managerOccupation",
        "manager2Name",
        "manager2Street",
        "manager2HouseNumber",
        "manager2Embg",
        "manager2Occupation",
      ],
    },
    "izjava-osnovac-29-32": {
      id: "izjava-osnovac-29-32",
      codeBadge: "Изјава чл. 29 и 32",
      thumbnailLabel: "Чл. 29 и 32",
      shortTitle: "Изјава на основач по чл. 29 и 32 од ЗТД",
      officialTitle: "ИЗЈАВА НА ОСНОВАЧ ПО ЧЛЕН 29 И 32 ОД ЗАКОНОТ ЗА ТРГОВСКИТЕ ДРУШТВА",
      institution: "Законска изјава — Закон за трговските друштва",
      institutionShort: "ЗТД",
      legalBasis: "Закон за трговските друштва, член 29 и член 32",
      theme: "legal-serif",
      sourceUrl: "https://www.crm.com.mk/mk/uslugi/izvrsham-upis-ili-zavrsham-obvrska/osnovaj-nov-subjekt",
      fields: [
        "companyName",
        "companyCity",
        "fullName",
        "citizenship",
        "embg",
        "idCardNumber",
        "address",
        ...(entityType === "doo"
          ? ([
              "coFounderName",
              "coFounderCitizenship",
              "coFounderEmbg",
              "coFounderIdCard",
              "coFounderAddress",
            ] as (keyof CitizenProfileData)[])
          : []),
      ],
    },
    "izjava-upravitel-32-183": {
      id: "izjava-upravitel-32-183",
      codeBadge: "Изјава чл. 32 и 183",
      thumbnailLabel: "Чл. 32 и 183",
      shortTitle: "Изјава на управител по чл. 32 и 183 од ЗТД",
      officialTitle: "ИЗЈАВА НА УПРАВИТЕЛ ПО ЧЛЕН 32 И 183 ОД ЗАКОНОТ ЗА ТРГОВСКИТЕ ДРУШТВА",
      institution: "Законска изјава — Закон за трговските друштва",
      institutionShort: "ЗТД",
      legalBasis: "Закон за трговските друштва, член 32 и член 183",
      theme: "legal-serif",
      sourceUrl: "https://www.crm.com.mk/mk/uslugi/izvrsham-upis-ili-zavrsham-obvrska/osnovaj-nov-subjekt",
      fields: [
        "managerName",
        "managerCitizenship",
        "managerEmbg",
        "managerIdCard",
        "managerAddress",
        "companyName",
        ...(entityType === "doo"
          ? ([
              "manager2Name",
              "manager2Citizenship",
              "manager2Embg",
              "manager2IdCard",
              "manager2Address",
            ] as (keyof CitizenProfileData)[])
          : []),
      ],
    },
    "izjava-tp-29": {
      id: "izjava-tp-29",
      codeBadge: "Изјава чл. 29",
      thumbnailLabel: "Изјава чл. 29",
      shortTitle: "Изјава по чл. 29 од ЗТД (ТП)",
      officialTitle: "ИЗЈАВА ПО ЧЛЕН 29 ОД ЗАКОНОТ ЗА ТРГОВСКИТЕ ДРУШТВА (ТРГОВЕЦ-ПОЕДИНЕЦ)",
      institution: "Законска изјава — Закон за трговските друштва",
      institutionShort: "ЗТД",
      legalBasis: "Закон за трговските друштва, член 29",
      theme: "legal-serif",
      sourceUrl: "https://uslugi.gov.mk/lifeevent/zapochnuvanje-biznis-111",
      fields: ["fullName", "embg", "idCardNumber", "address", "companyName", "companyCity"],
    },
    "ddv-01": {
      id: "ddv-01",
      codeBadge: "ДДВ-01",
      thumbnailLabel: "ДДВ-01",
      shortTitle: "Пријава за ДДВ регистрација",
      officialTitle: "ПРИЈАВА ЗА РЕГИСТРАЦИЈА ЗА ДАНОКОТ НА ДОДАДЕНА ВРЕДНОСТ",
      institution: "УЈП — Управа за јавни приходи",
      institutionShort: "УЈП ДДВ",
      legalBasis: "Закон за данокот на додадена вредност",
      theme: "ujp-teal",
      sourceUrl:
        "https://uslugi.gov.mk/service/registraciјa-za-celi-na-danokot-na-dodadena-vrednost-1661",
      fields: [
        "companyName",
        "companyAddress",
        "phone",
        "email",
        "nkdCode",
        "activity",
        "startDate",
        "estimatedTurnover",
        "fullName",
        "embg",
        "accountantName",
      ],
    },
    "ahv-hrana": {
      id: "ahv-hrana",
      codeBadge: "ОБ 8.5-4.2-46в03",
      thumbnailLabel: "АХВ 46в03",
      shortTitle: "Регистрација на објект со храна",
      officialTitle: "БАРАЊЕ ЗА РЕГИСТРАЦИЈА НА ОБЈЕКТ И ОПЕРАТОР СО ХРАНА",
      institution: "АХВ — Агенција за храна и ветеринарство на РСМ",
      institutionShort: "АХВ",
      legalBasis: "Закон за безбедност на храната, член 48 став 2 и член 49",
      theme: "ahv-emerald",
      sourceUrl: "https://fva.gov.mk",
      fields: [
        "companyName",
        "companyAddress",
        "companyMunicipality",
        "fullName",
        "embg",
        "address",
        "phone",
        "email",
        "nkdCode",
        "activity",
        "facilityType",
        "facilitySizeM2",
        "facilityCapacity",
      ],
    },
  };
}

export function compileRequiredBusinessDocuments(
  config: BusinessCompilationConfig,
): OfficialDocumentSpec[] {
  const catalog = getOfficialDocumentCatalog(config.entityType);
  const docs: OfficialDocumentSpec[] = [catalog["obrazec-po"]];

  if (config.entityType === "dooel" || config.entityType === "pdoo") {
    docs.push(
      catalog["izjava-osnovanje"],
      catalog["izjava-osnovac-29-32"],
      catalog["izjava-upravitel-32-183"],
    );
  } else if (config.entityType === "doo") {
    docs.push(
      catalog["dogovor-osnovanje"],
      catalog["izjava-osnovac-29-32"],
      catalog["izjava-upravitel-32-183"],
    );
  } else if (config.entityType === "tp") {
    docs.push(catalog["izjava-tp-29"]);
  }

  if (config.includeVat) {
    docs.push(catalog["ddv-01"]);
  }

  if (config.sector === "bakery-food") {
    docs.push(catalog["ahv-hrana"]);
  }

  return docs;
}

export function getDocumentCompletionStats(
  doc: OfficialDocumentSpec,
  values: Partial<CitizenProfileData>,
  previewSource: Partial<CitizenProfileData>,
): {
  filledCount: number;
  totalCount: number;
  ghostPreviewCount: number;
  previewableKeys: (keyof CitizenProfileData)[];
} {
  const effectiveValues = withBusinessDefaults(values);
  const effectivePreview = withBusinessDefaults(previewSource);

  let filledCount = 0;
  const previewableKeys: (keyof CitizenProfileData)[] = [];

  for (const key of doc.fields) {
    const committed = (effectiveValues[key] ?? "").trim();
    if (committed.length > 0) {
      filledCount += 1;
    } else if ((effectivePreview[key] ?? "").trim().length > 0) {
      previewableKeys.push(key);
    }
  }

  return {
    filledCount,
    totalCount: doc.fields.length,
    ghostPreviewCount: previewableKeys.length,
    previewableKeys,
  };
}

export function getDefaultDocumentCheckboxes(entityType: BusinessEntityType): Record<string, boolean> {
  return {
    "po-auth-founder": true,
    "po-auth-agent": false,
    "po-type-tp": entityType === "tp",
    "po-type-dooel": entityType === "dooel",
    "po-type-doo": entityType === "doo",
    "po-type-pdoo": entityType === "pdoo",
    "po-type-ad": false,
    "po-type-jtd": false,
    "po-type-kd": false,
    "po-type-branch": false,
    "po-type-other": false,
    "po-scope-unlimited": true,
    "po-nkd-general": true,
    "po-foreign-trade": true,
    "po-att-act": true,
    "po-att-zp": true,
    "po-att-art29": true,
    "po-att-id": true,
    "ddv-voluntary": true,
    "ddv-mandatory": false,
    "ddv-econsent": true,
  };
}

function renderEmbgCellsHtml(embgRaw: string): string {
  const cleaned = embgRaw.replace(/\s+/g, "");
  const cells: string[] = [];
  for (let i = 0; i < 13; i += 1) {
    const ch = cleaned[i] ? escapeHtml(cleaned[i]!) : "&nbsp;";
    cells.push(`<span class="embg-cell">${ch}</span>`);
  }
  return `<span class="embg-strip">${cells.join("")}</span>`;
}

function renderLegalTemplateHtml(
  template: string,
  values: Partial<CitizenProfileData>,
  useSecondaryPerson = false,
): string {
  const e = escapeHtml;
  const replaced = template.replace(/\{([a-z0-9_]+)\}/g, (_match, tokenName: string) => {
    const meta = LEGAL_TOKEN_MAP[tokenName];
    if (!meta) return `<strong>${e(tokenName)}</strong>`;
    const key = useSecondaryPerson && meta.secondaryFieldKey ? meta.secondaryFieldKey : meta.fieldKey;
    const raw = (values[key] ?? "").trim();
    return raw
      ? `<span class="token-val">${e(raw)}</span>`
      : `<span class="empty-line">${e(meta.placeholder)}</span>`;
  });

  return replaced
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "";
      if (
        trimmed === "ИЗЈАВА" ||
        trimmed === "ДОГОВОР ЗА ОСНОВАЊЕ" ||
        trimmed === "на" ||
        trimmed.startsWith("ЗА ОСНОВАЊЕ НА ") ||
        /^Член\s+\d+$/.test(trimmed) ||
        /^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|Х|ХI)\s+[А-ЯЃЌЅЉЊЏЈ\s]+$/.test(trimmed) ||
        trimmed === "Управител на Друштвото"
      ) {
        return `<p class="legal-heading">${trimmed}</p>`;
      }
      return `<p class="legal-line">${trimmed}</p>`;
    })
    .filter(Boolean)
    .join("\n");
}

/**
 * Generates a standalone, XSS-escaped, print-ready A4 HTML+CSS bundle
 * reproducing every compiled Macedonian business registration document.
 * Zero scripts, zero remote calls, zero external assets.
 */
export function buildOfficialDocumentsHtml(
  docs: OfficialDocumentSpec[],
  rawValues: Partial<CitizenProfileData>,
  config: BusinessCompilationConfig,
  now = new Date(),
): string {
  const e = escapeHtml;
  const entityLabel = formatEntitySuffix(config.entityType);
  const dateStr = `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.${now.getFullYear()}`;
  const values = withBusinessDefaults(rawValues, { includeBuiltInDefaults: true, dateStr });

  const val = (key: keyof CitizenProfileData, fallback = "________________") => {
    const raw = (values[key] ?? "").trim();
    return raw ? e(raw) : `<span class="empty-line">${e(fallback)}</span>`;
  };

  const fullFirmTitle = () => {
    const name = (values.companyName ?? "").trim();
    const city = (values.companyCity ?? values.city ?? "Скопје").trim();
    if (!name) return `<span class="empty-line">________________ ${e(entityLabel)}</span>`;
    if (config.entityType === "tp") {
      return `Трговец поединец ${e(name)} ${e(city)} ТП`;
    }
    return `Друштво за производство, трговија и услуги ${e(name.toUpperCase())} ${e(entityLabel)} увоз-извоз ${e(city)}`;
  };

  const pagesHtml = docs
    .flatMap((doc) => {
      if (doc.id === "obrazec-po") {
        return [
          `<article class="sheet crm-sheet">
  <header class="crm-header">
    <div class="crm-brand">
      <div class="crm-diamond"><span>ЦР</span></div>
      <div>
        <div class="crm-org">ЦЕНТРАЛЕН РЕГИСТАР НА РЕПУБЛИКА СЕВЕРНА МАКЕДОНИЈА</div>
        <div class="crm-url">www.crm.com.mk · Едношалтерски систем</div>
      </div>
    </div>
    <div class="crm-code">Образец ПО</div>
  </header>
  <h1 class="crm-main-title">${e(doc.officialTitle)}</h1>
  <section class="crm-box">
    <div class="crm-sec-title">1. Подносител на пријавата</div>
    <div class="grid-2">
      <div><label>Презиме</label><div class="cell-val">${val("lastName")}</div></div>
      <div><label>Име</label><div class="cell-val">${val("firstName")}</div></div>
    </div>
    <div class="row-embg"><label>ЕМБГ</label>${renderEmbgCellsHtml(values.embg ?? "")}</div>
    <div class="grid-3">
      <div><label>Улица и број</label><div class="cell-val">${val("street", "________")} ${val("houseNumber", "")}</div></div>
      <div><label>Место / Општина</label><div class="cell-val">${val("city", "____")} / ${val("municipality", "____")}</div></div>
      <div><label>Телефон</label><div class="cell-val">${val("phone")}</div></div>
    </div>
  </section>
  <section class="crm-box">
    <div class="crm-sec-title">2.1 Вид на субјект на упис во трговскиот регистар</div>
    <div class="checks-row">
      <span>${config.entityType === "tp" ? "☑" : "☐"} Трговец-поединец (ТП)</span>
      <span>${config.entityType === "dooel" ? "☑" : "☐"} ДООЕЛ</span>
      <span>${config.entityType === "doo" ? "☑" : "☐"} ДОО</span>
      <span>${config.entityType === "pdoo" ? "☑" : "☐"} ПДОО</span>
      <span>☐ Акционерско друштво (АД)</span>
      <span>☐ Подружница</span>
    </div>
  </section>
  <section class="crm-box">
    <div class="crm-sec-title">3. Фирма / Назив и 6. Седиште на субјектот</div>
    <div><label>Полн назив на фирмата</label><div class="cell-val">${fullFirmTitle()}</div></div>
    <div class="grid-2" style="margin-top:6px">
      <div><label>4. Скратен назив</label><div class="cell-val">${val("shortName")} ${e(entityLabel)}</div></div>
      <div><label>5.2 Времетраење</label><div class="cell-val">☑ Неограничено &nbsp; ☐ Ограничено</div></div>
    </div>
    <div class="grid-3" style="margin-top:6px">
      <div><label>Општина и место</label><div class="cell-val">${val("companyMunicipality", "____")}, ${val("companyCity", "____")}</div></div>
      <div><label>Улица и број</label><div class="cell-val">${val("companyStreet", "________")} бр. ${val("companyHouseNumber", "__")}</div></div>
      <div><label>7. Основна главнина</label><div class="cell-val">${config.entityType === "tp" ? "Не е применливо (ТП)" : `${val("foundingCapital", "")} ${val("capitalCurrency", "")}`}</div></div>
    </div>
  </section>
  <section class="crm-box">
    <div class="crm-sec-title">8. Основач(и) и 9.1 Орган на управување / Управител</div>
    <div class="grid-2">
      <div><label>Основач / Управител</label><div class="cell-val">${val("managerName")} (${val("managerOccupation", "Управител")})</div></div>
      <div><label>Овластување во правниот промет</label><div class="cell-val">☑ Неограничено овластување</div></div>
    </div>
    ${config.entityType === "doo" ? `<div style="margin-top:6px"><label>Втор содружник (ДОО)</label><div class="cell-val">${val("coFounderName")} · ЕМБГ: ${val("coFounderEmbg")}</div></div>` : ""}
  </section>
  <section class="crm-box">
    <div class="crm-sec-title">10 / 15. Претежна дејност (НКД), 16. Банка и 17. Контакт</div>
    <div class="grid-3">
      <div><label>Шифра НКД</label><div class="cell-val">${val("nkdCode", "____")}</div></div>
      <div style="grid-column:span 2"><label>Назив на претежна дејност</label><div class="cell-val">${val("activity")}</div></div>
    </div>
    <div class="grid-2" style="margin-top:6px">
      <div><label>16. Избор на банка за прва сметка</label><div class="cell-val">${val("bankName")}</div></div>
      <div><label>17. Е-пошта за контакт</label><div class="cell-val">${val("email")}</div></div>
    </div>
  </section>
  <section class="crm-box">
    <div class="crm-sec-title">Прилози кон пријавата</div>
    <div class="checks-row">
      <span>☑ Акт за основање (Изјава / Договор)</span>
      <span>☑ Заверен потпис (ЗП образец)</span>
      <span>☑ Изјава по член 29 и член 32 од ЗТД</span>
      <span>☑ Изјава од управител и документ за идентификација</span>
    </div>
  </section>
  <footer class="sig-footer">
    <div>Место и датум: <strong>${val("companyCity", "Скопје")}, ${e(values.docDate ?? dateStr)} год.</strong></div>
    <div>Потпис на подносител: ________________________</div>
  </footer>
</article>`,
        ];
      }

      if (doc.id === "izjava-osnovanje") {
        const pdooNotice =
          config.entityType === "pdoo"
            ? `<div class="draft-banner">Забелешка за ПДОО: Официјалниот текст за ПДОО не е доставен — прикажан е текстот на Изјава за основање (за 1 основач) како привремен образец. Доколку ПДОО го основаат 2 или 3 физички лица, потребен е Договор за основање.</div>`
            : "";
        return [
          `<article class="sheet serif-sheet">${pdooNotice}${renderLegalTemplateHtml(foundingStatementTemplate(config.entityType), values)}</article>`,
        ];
      }

      if (doc.id === "dogovor-osnovanje") {
        return [
          `<article class="sheet serif-sheet">${renderLegalTemplateHtml(TEXT_D_DOGOVOR_OSNOVANJE_DOO, values)}</article>`,
        ];
      }

      if (doc.id === "izjava-osnovac-29-32") {
        const page1 = `<article class="sheet serif-sheet">${renderLegalTemplateHtml(TEXT_B_IZJAVA_OSNOVAC_29_32, values, false)}</article>`;
        if (config.entityType === "doo") {
          const page2 = `<article class="sheet serif-sheet">${renderLegalTemplateHtml(TEXT_B_IZJAVA_OSNOVAC_29_32, values, true)}</article>`;
          return [page1, page2];
        }
        return [page1];
      }

      if (doc.id === "izjava-upravitel-32-183") {
        const page1 = `<article class="sheet serif-sheet">${renderLegalTemplateHtml(TEXT_C_IZJAVA_UPRAVITEL_32_183, values, false)}</article>`;
        if (config.entityType === "doo") {
          const page2 = `<article class="sheet serif-sheet">${renderLegalTemplateHtml(TEXT_C_IZJAVA_UPRAVITEL_32_183, values, true)}</article>`;
          return [page1, page2];
        }
        return [page1];
      }

      if (doc.id === "izjava-tp-29") {
        return [
          `<article class="sheet serif-sheet">
  <div class="draft-banner">Официјалниот текст за Изјава по член 29 од ЗТД за Трговец-поединец (ТП) не е доставен — прикажани се задолжителните рубрики како привремен образец.</div>
  <p class="legal-heading">ИЗЈАВА ПО ЧЛЕН 29 ОД ЗАКОНОТ ЗА ТРГОВСКИТЕ ДРУШТВА</p>
  <p class="legal-line"><strong>1. Податоци за трговецот-поединец:</strong> ${val("fullName")}, ЕМБГ ${val("embg")}, л.к. бр. ${val("idCardNumber")}, адреса ${val("address")}.</p>
  <p class="legal-line"><strong>2. Фирма и седиште:</strong> ${fullFirmTitle()}, ${val("companyCity", "Скопје")}.</p>
  <p class="legal-line"><strong>3. Изјава по член 29 од ЗТД:</strong> [Место за официјалниот текст на изјавата за непостоење законски ограничувања за упис на ТП].</p>
  <footer class="sig-footer">
    <div>${val("companyCity", "Скопје")}, ${e(values.docDate ?? dateStr)}</div>
    <div>Трговец-поединец: ________________________ (${val("fullName")})</div>
  </footer>
</article>`,
        ];
      }

      if (doc.id === "ddv-01") {
        return [
          `<article class="sheet ujp-teal-sheet">
  <header class="ddv-header">
    <div>
      <div class="ddv-agency">УПРАВА ЗА ЈАВНИ ПРИХОДИ · РСМ</div>
      <h1 class="ddv-title">${e(doc.officialTitle)}</h1>
      <div class="ddv-sub">Закон за данокот на додадена вредност</div>
    </div>
    <div>
      <div class="ddv-badge">ДДВ-01</div>
      <div class="stamp-box teal-stamp">Датум и број на прием (УЈП)</div>
    </div>
  </header>
  <div class="teal-section">ПОДАТОЦИ ЗА ДАНОЧНИОТ ОБВРЗНИК</div>
  <table class="ddv-table">
    <tr><th>Назив на даночен обврзник (${e(entityLabel)})</th><td>${fullFirmTitle()}</td></tr>
    <tr><th>Седиште / Адреса</th><td>${val("companyAddress")}</td></tr>
    <tr><th>Телефон и е-пошта</th><td>${val("phone")} · ${val("email")}</td></tr>
  </table>
  <div class="teal-section">ПРАВЕН ОСНОВ ЗА РЕГИСТРАЦИЈА ЗА ДДВ</div>
  <div class="ddv-box">
    ☑ <strong>Доброволна регистрација</strong> од почеток на вршење дејност &nbsp;&nbsp; ☐ Задолжителна регистрација (над законскиот праг од 2.000.000 денари)
  </div>
  <div class="teal-section">ПОДАТОЦИ ЗА ВРШЕЊЕ НА ДЕЈНОСТ</div>
  <table class="ddv-table">
    <tr><th>Претежна дејност (НКД шифра и опис)</th><td><strong>${val("nkdCode")}</strong> — ${val("activity")}</td></tr>
    <tr><th>Правна форма и датум на почеток</th><td>${e(entityLabel)} · Почеток: ${val("startDate", dateStr)}</td></tr>
    <tr><th>Претпоставен годишен промет (во МКД)</th><td>${val("estimatedTurnover", "________")} денари</td></tr>
    <tr><th>Овластен потписник и ЕМБГ</th><td>${val("fullName")} (ЕМБГ: ${val("embg")})</td></tr>
    <tr><th>Овластено сметководствено биро</th><td>${val("accountantName", "________")}</td></tr>
  </table>
  <div class="ddv-box" style="margin-top:8px">☑ Согласен сум решенијата и актите од УЈП да се доставуваат електронски преку системот е-Даноци.</div>
  <footer class="sig-footer">
    <div>Датум: <strong>${e(values.docDate ?? dateStr)}</strong></div>
    <div>Потписник: <strong>${val("fullName")}</strong> &nbsp; ______________________</div>
  </footer>
</article>`,
        ];
      }

      if (doc.id === "ahv-hrana") {
        return [
          `<article class="sheet ahv-sheet">
  <header class="ahv-header">
    <div>
      <div class="ahv-to">ДО: АГЕНЦИЈА ЗА ХРАНА И ВЕТЕРИНАРСТВО НА РСМ</div>
      <div class="ahv-pe">Подрачна единица: <strong>${val("companyMunicipality", "Скопје")}</strong></div>
    </div>
    <div class="ahv-code">ОБ 8.5-4.2-46в03</div>
  </header>
  <h1 class="ahv-title">Б А Р А Њ Е<br><span>за регистрација на објект и оператор со храна</span></h1>
  <table class="ahv-table">
    <tr><td class="num">1.</td><th>Назив на операторот со храна</th><td>${fullFirmTitle()}</td></tr>
    <tr><td class="num">2.</td><th>Адреса на седиштето</th><td>${val("companyAddress")}</td></tr>
    <tr><td class="num">3.</td><th>Матичен број (ЕМБС) и ЕДБ</th><td>По решение од ЦРРСМ при основање</td></tr>
    <tr><td class="num">4.</td><th>Овластено лице за застапување</th><td>${val("fullName")} · ЕМБГ: ${val("embg")} · Адреса: ${val("address")}</td></tr>
    <tr><td class="num">5.</td><th>Одговорно лице во објектот</th><td>${val("fullName")} · ЕМБГ: ${val("embg")} · Адреса: ${val("address")} · Тел: ${val("phone")} · Е-пошта: ${val("email")}</td></tr>
    <tr><td class="num">6.</td><th>Активност / дејност со храна</th><td>Шифра НКД <strong>${val("nkdCode")}</strong> — ${val("activity")}</td></tr>
    <tr><td class="num">7.</td><th>Точна адреса на објектот со храна</th><td>${val("companyAddress")} · Општина ${val("companyMunicipality")}</td></tr>
    <tr><td class="num">8.</td><th>Вид на објект, површина и капацитет</th><td>${val("facilityType")} · Површина: <strong>${val("facilitySizeM2")}</strong> · Капацитет: <strong>${val("facilityCapacity")}</strong></td></tr>
  </table>
  <p class="ahv-declaration">Изјавувам дека објектот од точка 7 на ова барање ги исполнува условите за вршење на активноста/дејноста наведена во точка 6 на ова барање, утврдени со прописите од областа на безбедност на храна.</p>
  <footer class="sig-footer">
    <div>Место и датум: <strong>${val("companyCity", "Скопје")}, ${e(values.docDate ?? dateStr)}</strong></div>
    <div>М.П. &nbsp;&nbsp;&nbsp; Овластено лице: ________________________</div>
  </footer>
</article>`,
        ];
      }
      return [];
    })
    .join("\n");

  return `<!doctype html>
<html lang="mk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>CivicAI — Пакет подготвителни обрасци (${e(entityLabel)})</title>
<style>
  *{box-sizing:border-box}
  body{font-family:"IBM Plex Sans",Arial,sans-serif;background:#f4f1ea;color:#18181b;margin:0;padding:24px;line-height:1.45}
  .sheet{background:#fffdf9;max-width:210mm;margin:0 auto 28px;padding:14mm 16mm;border:1px solid #d6d0c4;box-shadow:0 8px 24px rgba(0,0,0,.06);break-after:page}
  .crm-sheet{padding:10mm 14mm}
  .sheet:last-child{break-after:auto}
  .draft-banner{font-size:11px;color:#7c2d12;background:#fef3c7;border:1px dashed #d97706;padding:6px 10px;border-radius:6px;margin-bottom:12px}
  .crm-header{display:flex;justify-content:space-between;align-items:center;border-bottom:2.5px solid #991b1b;padding-bottom:6px;margin-bottom:8px}
  .crm-brand{display:flex;align-items:center;gap:10px}
  .crm-diamond{width:30px;height:30px;background:#991b1b;color:#fff;transform:rotate(45deg);display:grid;place-items:center;font-weight:700;font-size:11px}
  .crm-diamond span{transform:rotate(-45deg)}
  .crm-org{font-weight:800;font-size:12px;letter-spacing:.03em}
  .crm-url{font-size:10px;color:#57534e}
  .crm-code{font-weight:800;font-size:15px;color:#991b1b;border:2px solid #991b1b;padding:2px 9px;border-radius:6px}
  .crm-main-title{font-size:12.5px;text-align:center;font-weight:800;margin:6px 0 9px}
  .crm-box{border:1.5px solid #292524;border-radius:8px;padding:6px 10px;margin-bottom:7px}
  .crm-sec-title{font-size:10.5px;font-weight:700;color:#991b1b;margin-bottom:4px;text-transform:uppercase}
  .grid-2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .grid-3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
  label{display:block;font-size:9.5px;color:#57534e;margin-bottom:1px}
  .cell-val{font-size:11.5px;font-weight:600;border-bottom:1px solid #a8a29e;padding:1px 4px;min-height:18px}
  .token-val{font-weight:700;border-bottom:1px solid #78716c;padding:0 2px}
  .empty-line{color:#a8a29e;font-weight:400;border-bottom:1px solid #a8a29e;padding:0 4px}
  .row-embg{display:flex;align-items:center;gap:10px;margin:5px 0}
  .embg-strip{display:inline-grid;grid-template-columns:repeat(13,19px);border:1.5px solid #292524;border-radius:3px;overflow:hidden}
  .embg-cell{height:20px;display:grid;place-items:center;font-family:monospace;font-weight:700;font-size:11.5px;border-right:1px solid #78716c}
  .embg-cell:last-child{border-right:0}
  .checks-row{display:flex;flex-wrap:wrap;gap:12px;font-size:11px;font-weight:600}
  .serif-sheet{font-family:"Source Serif 4",Georgia,serif;line-height:1.58}
  .legal-heading{text-align:center;font-weight:700;font-size:13.5px;margin:10px 0 6px}
  .legal-line{font-size:12.5px;margin:0 0 7px;text-align:justify}
  .stamp-box{border:1.5px solid #2B8A82;padding:6px 10px;font-size:10px;text-align:center;min-width:150px}
  .ddv-header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #2B8A82;padding-bottom:10px;margin-bottom:10px}
  .ddv-agency{font-size:12px;font-weight:800;color:#2B8A82}
  .ddv-title{font-size:14.5px;margin:4px 0}
  .ddv-sub{font-size:10.5px;color:#57534e}
  .ddv-badge{background:#2B8A82;color:#fff;font-weight:800;text-align:center;padding:4px 12px;border-radius:4px;margin-bottom:6px}
  .teal-stamp{border-color:#2B8A82;color:#2B8A82}
  .teal-section{background:#2B8A82;color:#fff;font-weight:700;font-size:11px;padding:4px 9px;margin-top:8px}
  .ddv-table{width:100%;border-collapse:collapse;font-size:12px}
  .ddv-table th,.ddv-table td{border:1px solid #2B8A82;padding:6px 9px;text-align:left}
  .ddv-table th{background:#e6f4f2;width:36%;font-weight:700}
  .ddv-box{border:1px solid #2B8A82;padding:7px 10px;font-size:12px}
  .ahv-header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #166534;padding-bottom:8px}
  .ahv-to{font-weight:800;font-size:12.5px;color:#14532d}
  .ahv-pe{font-size:11.5px;margin-top:2px}
  .ahv-code{font-family:monospace;font-size:11px;border:1px solid #166534;padding:3px 8px;border-radius:4px}
  .ahv-title{text-align:center;font-size:16px;letter-spacing:.08em;margin:12px 0}
  .ahv-title span{display:block;font-size:12.5px;letter-spacing:normal;font-weight:600;margin-top:3px}
  .ahv-table{width:100%;border-collapse:collapse;font-size:12px}
  .ahv-table th,.ahv-table td{border:1px solid #3f6212;padding:6px 8px;text-align:left}
  .ahv-table .num{width:28px;text-align:center;font-weight:700;background:#f0fdf4}
  .ahv-table th{width:33%;background:#f7fee7}
  .ahv-declaration{margin-top:12px;font-size:11.5px;line-height:1.5;text-align:justify}
  .sig-footer{margin-top:14px;padding-top:8px;display:flex;justify-content:space-between;align-items:flex-end;font-size:11.5px}
  @page{size:A4;margin:0}
  @media print{body{background:#fff;padding:0}.sheet{box-shadow:none;border:0;margin:0;padding:14mm 16mm;max-width:none}.crm-sheet{padding:10mm 14mm}}
</style>
</head>
<body>
${pagesHtml}
</body>
</html>`;
}
