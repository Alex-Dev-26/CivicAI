import { escapeHtml } from "@/lib/life-event-forms";
import type { BusinessEntityType } from "@/lib/business-wizard";
import type { BusinessSectorPresetId, CitizenProfileData } from "@/lib/citizen-profile";

export type OfficialDocumentId =
  | "obrazec-po"
  | "osnovacki-akt"
  | "ujp-rdo"
  | "ddv-01"
  | "ahv-hrana"
  | "obrazec-pp";

export type OfficialDocumentTheme = "crm-crimson" | "legal-serif" | "ujp-charcoal" | "ujp-teal" | "ahv-emerald";

export type OfficialDocumentSpec = {
  id: OfficialDocumentId;
  codeBadge: string;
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
  includeAmendmentForm: boolean;
};

export const SECTOR_PRESETS: {
  id: BusinessSectorPresetId;
  label: string;
  shortNoun: string;
  badge: string;
  includesFoodSafety: boolean;
}[] = [
  {
    id: "bakery-food",
    label: "Пекара / Храна",
    shortNoun: "пекара",
    badge: "+ АХВ регистрација",
    includesFoodSafety: true,
  },
  {
    id: "it-services",
    label: "ИТ / Услуги",
    shortNoun: "ИТ студио",
    badge: "Стандарден пакет",
    includesFoodSafety: false,
  },
  {
    id: "retail-trade",
    label: "Трговија / Малопродажба",
    shortNoun: "продавница",
    badge: "Стандарден пакет",
    includesFoodSafety: false,
  },
];

export function getOfficialDocumentCatalog(entityType: BusinessEntityType): Record<OfficialDocumentId, OfficialDocumentSpec> {
  const entityShort = entityType === "tp" ? "ТП" : entityType === "doo" ? "ДОО" : "ДООЕЛ";
  const actTitle =
    entityType === "tp"
      ? "ИЗЈАВА ЗА УПИС И ЛИЧНА ОДГОВОРНОСТ НА ТРГОВЕЦ-ПОЕДИНЕЦ"
      : entityType === "doo"
        ? "ОДЛУКА ЗА УСВОЈУВАЊЕ НА ДОГОВОР ЗА ОСНОВАЊЕ И ИМЕНУВАЊЕ НА УПРАВИТЕЛ"
        : "ОДЛУКА ЗА УСВОЈУВАЊЕ НА ИЗЈАВА ЗА ОСНОВАЊЕ И ИМЕНУВАЊЕ НА УПРАВИТЕЛ";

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
    "foundingCapital",
    "capitalCurrency",
    "occupation",
    "nkdCode",
    "activity",
    "bankName",
    "email",
    ...(entityType === "doo" ? (["coFounders", "coFounderEmbg", "coFounderShare"] as (keyof CitizenProfileData)[]) : []),
  ];

  return {
    "obrazec-po": {
      id: "obrazec-po",
      codeBadge: "Образец ПО",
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
    "osnovacki-akt": {
      id: "osnovacki-akt",
      codeBadge: entityType === "doo" ? "Договор / Одлука" : "Одлука ЗТД",
      shortTitle: entityType === "tp" ? "Изјава за основање ТП" : "Одлука и Изјава за основање",
      officialTitle: actTitle,
      institution: "Основачки акт — Закон за трговските друштва",
      institutionShort: "ЗТД АКТ",
      legalBasis:
        entityType === "tp"
          ? "Член 12–19 од Законот за трговските друштва"
          : "Член 170 став 3 и член 183 од Законот за трговските друштва",
      theme: "legal-serif",
      sourceUrl: "https://www.crm.com.mk/mk/uslugi/izvrsham-upis-ili-zavrsham-obvrska/osnovaj-nov-subjekt",
      fields: [
        "fullName",
        "embg",
        "address",
        "city",
        "companyName",
        "companyAddress",
        "companyMunicipality",
        "foundingCapital",
        "capitalCurrency",
        "activity",
        ...(entityType === "doo" ? (["coFounders"] as (keyof CitizenProfileData)[]) : []),
      ],
    },
    "ujp-rdo": {
      id: "ujp-rdo",
      codeBadge: "УЈП-РДО",
      shortTitle: "Регистрација на даночен обврзник",
      officialTitle: "ПРИЈАВА ЗА РЕГИСТРАЦИЈА НА ДАНОЧЕН ОБВРЗНИК",
      institution: "УЈП — Управа за јавни приходи (Министерство за финансии)",
      institutionShort: "УЈП",
      legalBasis: "Закон за даночна постапка · Доделување и потврда на ЕДБ",
      theme: "ujp-charcoal",
      sourceUrl:
        "https://www.crm.com.mk/mk/uslugi/izvrsham-upis-ili-zavrsham-obvrska/osnovaj-nov-subjekt/samostojna-registratsija-na-subjekt",
      fields: [
        "companyName",
        "shortName",
        "citizenship",
        "companyStreet",
        "companyHouseNumber",
        "postalCode",
        "companyCity",
        "companyMunicipality",
        "phone",
        "email",
        "activity",
        "bankAccount",
        "bankName",
        "fullName",
        "embg",
        "accountantName",
      ],
    },
    "ddv-01": {
      id: "ddv-01",
      codeBadge: "ДДВ-01",
      shortTitle: "Пријава за ДДВ регистрација",
      officialTitle: "ПРИЈАВА ЗА РЕГИСТРАЦИЈА ЗА ДАНОКОТ НА ДОДАДЕНА ВРЕДНОСТ",
      institution: "УЈП — Управа за јавни приходи",
      institutionShort: "УЈП ДДВ",
      legalBasis: "Сл. весник на РСМ бр. 279/19 · Праг 2.000.000 ден. / Доброволна пријава (etax.ujp.gov.mk)",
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
      shortTitle: "Регистрација на објект со храна",
      officialTitle: "БАРАЊЕ ЗА РЕГИСТРАЦИЈА НА ОБЈЕКТ И ОПЕРАТОР СО ХРАНА",
      institution: "АХВ — Агенција за храна и ветеринарство на РСМ",
      institutionShort: "АХВ",
      legalBasis:
        "Член 45 (НАССР), Член 48 и 49 (регистрација на оператор) и Член 83 од Законот за безбедност на храната (Сл. весник бр. 123/15)",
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
    "obrazec-pp": {
      id: "obrazec-pp",
      codeBadge: "Образец ПП",
      shortTitle: "Пријава за промена кај субјект",
      officialTitle:
        "ПРИЈАВА ЗА УПИС НА ПРОМЕНА КАЈ СУБЈЕКТ ВО ТРГОВСКИОТ РЕГИСТАР И РЕГИСТАРОТ НА ДРУГИ ПРАВНИ ЛИЦА",
      institution: "ЦРРСМ — Централен регистар на Република Северна Македонија",
      institutionShort: "ЦРРСМ ПП",
      legalBasis: "Дополнителен образец за последователни промени (адреса, дејност, управител, главнина)",
      theme: "crm-crimson",
      sourceUrl: "https://www.crm.com.mk",
      fields: [
        "lastName",
        "firstName",
        "embg",
        "phone",
        "companyName",
        "companyMunicipality",
        "companyStreet",
        "companyHouseNumber",
        "changeDescription",
        "email",
      ],
    },
  };
}

export function compileRequiredBusinessDocuments(
  config: BusinessCompilationConfig,
): OfficialDocumentSpec[] {
  const catalog = getOfficialDocumentCatalog(config.entityType);
  const docs: OfficialDocumentSpec[] = [
    catalog["obrazec-po"],
    catalog["osnovacki-akt"],
    catalog["ujp-rdo"],
  ];

  if (config.includeVat) {
    docs.push(catalog["ddv-01"]);
  }

  if (config.sector === "bakery-food") {
    docs.push(catalog["ahv-hrana"]);
  }

  if (config.includeAmendmentForm) {
    docs.push(catalog["obrazec-pp"]);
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
  let filledCount = 0;
  const previewableKeys: (keyof CitizenProfileData)[] = [];

  for (const key of doc.fields) {
    const committed = (values[key] ?? "").trim();
    if (committed.length > 0) {
      filledCount += 1;
    } else if ((previewSource[key] ?? "").trim().length > 0) {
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
    "rdo-first-reg": true,
    "rdo-change": false,
    "ddv-voluntary": true,
    "ddv-mandatory": false,
    "ddv-econsent": true,
    "pp-addr": true,
    "pp-act": true,
    "pp-mgr": false,
    "pp-cap": false,
  };
}

export function formatEntitySuffix(entityType: BusinessEntityType): string {
  return entityType === "tp" ? "ТП" : entityType === "doo" ? "ДОО" : "ДООЕЛ";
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

/**
 * Generates a standalone, XSS-escaped, print-ready A4 HTML+CSS bundle
 * reproducing the authentic visual appearance of every compiled Macedonian official form.
 * Zero scripts, zero remote calls, zero external assets.
 */
export function buildOfficialDocumentsHtml(
  docs: OfficialDocumentSpec[],
  values: Partial<CitizenProfileData>,
  config: BusinessCompilationConfig,
  now = new Date(),
): string {
  const e = escapeHtml;
  const entityLabel = formatEntitySuffix(config.entityType);
  const dateStr = `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.${now.getFullYear()}`;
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
    .map((doc) => {
      if (doc.id === "obrazec-po") {
        return `<article class="sheet crm-sheet">
  <div class="draft-banner">CivicAI · Интерактивен подготвителен образец — проверете ги податоците пред поднесување во ЦРРСМ</div>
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
      <div><label>7. Основна главнина</label><div class="cell-val">${config.entityType === "tp" ? "Не е применливо (ТП)" : `${val("foundingCapital", "5.000")} ${val("capitalCurrency", "EUR")}`}</div></div>
    </div>
  </section>
  <section class="crm-box">
    <div class="crm-sec-title">8. Основач(и) и 9.1 Орган на управување / Управител</div>
    <div class="grid-2">
      <div><label>Основач / Управител</label><div class="cell-val">${val("firstName", "")} ${val("lastName", "")} (${val("occupation", "Управител")})</div></div>
      <div><label>Овластување во правниот промет</label><div class="cell-val">☑ Неограничено овластување</div></div>
    </div>
    ${config.entityType === "doo" ? `<div style="margin-top:6px"><label>Втор содружник и удел (ДОО)</label><div class="cell-val">${val("coFounders")} · ЕМБГ: ${val("coFounderEmbg")}</div></div>` : ""}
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
  <footer class="sig-footer">
    <div>Место и датум: <strong>${val("companyCity", "Скопје")}, ${e(dateStr)} год.</strong></div>
    <div>Потпис на подносител: ________________________</div>
  </footer>
</article>`;
      }

      if (doc.id === "osnovacki-akt") {
        return `<article class="sheet serif-sheet">
  <div class="draft-banner">CivicAI · Нацрт основачки акт — се заверува / потпишува електронски согласно ЗТД</div>
  <p class="legal-preamble">Врз основа на ${e(doc.legalBasis)}, основачот <strong>${val("fullName")}</strong> со ЕМБГ <strong>${val("embg")}</strong> и адреса на живеење <strong>${val("address")}, ${val("city", "Скопје")}</strong>${config.entityType === "doo" ? `, заедно со содружникот <strong>${val("coFounders")}</strong>` : ""}, на ден <strong>${e(dateStr)}</strong> година ја донесе следната:</p>
  <h1 class="decision-heading">О Д Л У К А</h1>
  <h2 class="decision-sub">${e(doc.officialTitle)}</h2>
  <div class="article-block">
    <div class="article-num">Член 1</div>
    <p>Со оваа Одлука се усвојува ${config.entityType === "doo" ? "Договорот за основање" : "Изјавата за основање"} на деловниот субјект ${fullFirmTitle()}, со седиште на адреса <strong>${val("companyAddress")}, Општина ${val("companyMunicipality")}</strong> и претежна дејност: <strong>${val("activity")}</strong>${config.entityType === "tp" ? "." : `, со основна главнина во износ од <strong>${val("foundingCapital", "5.000")} ${val("capitalCurrency", "EUR")}</strong>.`}</p>
  </div>
  <div class="article-block">
    <div class="article-num">Член 2</div>
    <p>За управител / овластено лице за застапување на субјектот се именува <strong>${val("fullName")}</strong>, ЕМБГ <strong>${val("embg")}</strong>, со место на живеење на <strong>${val("address")}</strong>, со неограничени овластувања во внатрешниот и надворешниот правен промет.</p>
  </div>
  <div class="article-block">
    <div class="article-num">Член 3</div>
    <p>Оваа Одлука влегува во сила со денот на нејзиното донесување и служи како прилог за упис во Единствениот трговски регистар при Централниот регистар на Република Северна Македонија.</p>
  </div>
  <div class="article-block">
    <div class="article-num spaced">О б р а з л о ж е н и е</div>
    <p>Согласно одредбите на Законот за трговските друштва, основачот ги утврди условите за основање, деловното име, седиштето, дејноста и застапувањето на субјектот, поради што беше одлучено како во диспозитивот на оваа Одлука.</p>
  </div>
  <footer class="sig-footer">
    <div>Во ${val("city", "Скопје")}, ${e(dateStr)} година</div>
    <div style="text-align:right">Основач / Претседавач:<br><br>___________________________<br><strong>${val("fullName")}</strong></div>
  </footer>
</article>`;
      }

      if (doc.id === "ujp-rdo") {
        return `<article class="sheet ujp-charcoal-sheet">
  <div class="draft-banner">CivicAI · Интерактивен подготвителен образец УЈП-РДО — проверете статус од едношалтерскиот упис</div>
  <header class="rdo-header">
    <div>
      <div class="rdo-pill">УЈП-РДО</div>
      <div class="rdo-ministry">Република Северна Македонија · Министерство за финансии</div>
      <div class="rdo-agency">УПРАВА ЗА ЈАВНИ ПРИХОДИ</div>
      <h1 class="rdo-title">${e(doc.officialTitle)}</h1>
    </div>
    <div class="stamp-box">Датум и број на прием<br><small>(пополнува УЈП)</small></div>
  </header>
  <table class="rdo-table">
    <tr><td class="rdo-lbl">1.1 Цел на поднесување</td><td>☑ Прва регистрација &nbsp;&nbsp; ☐ Промена на податоци</td></tr>
    <tr><td class="rdo-lbl">2.1 ЕДБ / ЕМБГ</td><td>${val("taxNumberEdb", "Се доделува интегрирано")} / ЕМБГ: ${val("embg")}</td></tr>
    <tr><td class="rdo-lbl">2.2 Полн назив / Име</td><td>${fullFirmTitle()}</td></tr>
    <tr><td class="rdo-lbl">2.3 Скратен назив</td><td>${val("shortName")} ${e(entityLabel)}</td></tr>
    <tr><td class="rdo-lbl">2.4 Државјанство</td><td>${val("citizenship", "РС Македонија")}</td></tr>
    <tr><td class="rdo-lbl">2.7 Адреса на седиште</td><td>${val("companyStreet")} бр. ${val("companyHouseNumber")}, ${val("postalCode", "1000")} ${val("companyCity")}, Општина ${val("companyMunicipality")} · Тел: ${val("phone")}</td></tr>
    <tr><td class="rdo-lbl">2.8 Електронска пошта</td><td>${val("email")}</td></tr>
    <tr><td class="rdo-lbl">3.1–3.5 Дејност и форма</td><td>Регистар: ЦРРСМ · Правна форма: <strong>${e(entityLabel)}</strong> · Претежна дејност: ${val("activity")}</td></tr>
    <tr><td class="rdo-lbl">4.1–4.2 Банка и сметка</td><td>${val("bankName")} · Сметка: ${val("bankAccount", "По отворање на трансакциска сметка")}</td></tr>
    <tr><td class="rdo-lbl">5.1 Директор / Основач</td><td>${val("fullName")} (ЕМБГ: ${val("embg")})</td></tr>
    <tr><td class="rdo-lbl">5.3 Сметководител</td><td>${val("accountantName", "Ќе се пријави дополнително")}</td></tr>
  </table>
  <footer class="sig-footer">
    <div>Датум на поднесување: <strong>${e(dateStr)}</strong></div>
    <div>М.П. &nbsp;&nbsp;&nbsp; Потпис на овластено лице: ________________________</div>
  </footer>
</article>`;
      }

      if (doc.id === "ddv-01") {
        return `<article class="sheet ujp-teal-sheet">
  <div class="draft-banner">CivicAI · Интерактивен подготвителен образец ДДВ-01 (е-Даноци: etax.ujp.gov.mk)</div>
  <header class="ddv-header">
    <div>
      <div class="ddv-agency">УПРАВА ЗА ЈАВНИ ПРИХОДИ · РСМ</div>
      <h1 class="ddv-title">${e(doc.officialTitle)}</h1>
      <div class="ddv-sub">Службен весник на РСМ бр. 279/19</div>
    </div>
    <div>
      <div class="ddv-badge">ДДВ-01</div>
      <div class="stamp-box teal-stamp">Датум и број на прием (УЈП)</div>
    </div>
  </header>
  <div class="teal-section">ПОДАТОЦИ ЗА ДАНОЧНИОТ ОБВРЗНИК</div>
  <table class="ddv-table">
    <tr><th>Назив на даночен обврзник</th><td>${fullFirmTitle()}</td></tr>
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
    <div>Датум: <strong>${e(dateStr)}</strong></div>
    <div>Потписник: <strong>${val("fullName")}</strong> &nbsp; ______________________</div>
  </footer>
</article>`;
      }

      if (doc.id === "ahv-hrana") {
        return `<article class="sheet ahv-sheet">
  <div class="draft-banner">CivicAI · Секторски образец за храна / пекара — Закон за безбедност на храната (Член 45, 48, 49 и 83)</div>
  <header class="ahv-header">
    <div>
      <div class="ahv-to">ДО: АГЕНЦИЈА ЗА ХРАНА И ВЕТЕРИНАРСТВО НА РСМ</div>
      <div class="ahv-pe">Подрачна единица: <strong>${val("companyMunicipality", "Скопје")}</strong></div>
    </div>
    <div class="ahv-code">ОБ 8.5-4.2-46в03 (1/2)</div>
  </header>
  <h1 class="ahv-title">Б А Р А Њ Е<br><span>за регистрација на објект и оператор со храна</span></h1>
  <table class="ahv-table">
    <tr><td class="num">1.</td><th>Назив на операторот со храна</th><td>${fullFirmTitle()}</td></tr>
    <tr><td class="num">2.</td><th>Адреса на седиштето</th><td>${val("companyAddress")}</td></tr>
    <tr><td class="num">3.</td><th>Матичен број (ЕМБС) и ЕДБ</th><td>По решение од ЦРРСМ / УЈП при основање</td></tr>
    <tr><td class="num">4.</td><th>Овластено лице за застапување</th><td>${val("fullName")} · ЕМБГ: ${val("embg")} · Адреса: ${val("address")}</td></tr>
    <tr><td class="num">5.</td><th>Одговорно лице во објектот</th><td>${val("fullName")} · Тел: ${val("phone")} · Е-пошта: ${val("email")}</td></tr>
    <tr><td class="num">6.</td><th>Активност / дејност со храна</th><td>Шифра НКД <strong>${val("nkdCode")}</strong> — ${val("activity")}</td></tr>
    <tr><td class="num">7.</td><th>Точна адреса на објектот со храна</th><td>${val("companyAddress")} · Општина ${val("companyMunicipality")}</td></tr>
    <tr><td class="num">8.</td><th>Вид на објект, површина и капацитет</th><td>${val("facilityType")} · Површина: <strong>${val("facilitySizeM2")}</strong> · Капацитет: <strong>${val("facilityCapacity")}</strong></td></tr>
  </table>
  <div class="ahv-law-note">
    <strong>Законска обврска (ЗБХ Сл. весник 123/15):</strong> Согласно Член 48 и 49, операторот поднесува барање за регистрација пред отпочнување со промет. Согласно Член 45 и Член 83, операторот воспоставува процедури за добра хигиенска пракса / НАССР принципи и здравствено-хигиенски прегледи за вработените лица.
  </div>
  <footer class="sig-footer">
    <div>Место и датум: <strong>${val("companyCity", "Скопје")}, ${e(dateStr)}</strong></div>
    <div>М.П. &nbsp;&nbsp;&nbsp; Овластено лице: ________________________</div>
  </footer>
</article>`;
      }

      return `<article class="sheet crm-sheet">
  <div class="draft-banner">CivicAI · Интерактивен подготвителен Образец ПП (за последователни промени во ЦРРСМ)</div>
  <header class="crm-header">
    <div class="crm-brand">
      <div class="crm-diamond"><span>ЦР</span></div>
      <div>
        <div class="crm-org">ЦЕНТРАЛЕН РЕГИСТАР НА РЕПУБЛИКА СЕВЕРНА МАКЕДОНИЈА</div>
        <div class="crm-url">www.crm.com.mk · Регистарски промени</div>
      </div>
    </div>
    <div class="crm-code">Образец ПП</div>
  </header>
  <h1 class="crm-main-title">${e(doc.officialTitle)}</h1>
  <section class="crm-box">
    <div class="crm-sec-title">1. Подносител на пријавата за промена</div>
    <div class="grid-2">
      <div><label>Презиме и име</label><div class="cell-val">${val("lastName")} ${val("firstName")}</div></div>
      <div><label>Контакт телефон и е-пошта</label><div class="cell-val">${val("phone")} · ${val("email")}</div></div>
    </div>
    <div class="row-embg"><label>ЕМБГ</label>${renderEmbgCellsHtml(values.embg ?? "")}</div>
  </section>
  <section class="crm-box">
    <div class="crm-sec-title">2. Податоци за постоечкиот субјект и вид на промена</div>
    <div><label>Фирма на субјектот</label><div class="cell-val">${fullFirmTitle()}</div></div>
    <div style="margin-top:6px"><label>Нова адреса / седиште</label><div class="cell-val">${val("companyStreet")} бр. ${val("companyHouseNumber")}, Општина ${val("companyMunicipality")}</div></div>
    <div style="margin-top:6px"><label>Опис на пријавената промена</label><div class="cell-val">${val("changeDescription")}</div></div>
  </section>
  <footer class="sig-footer">
    <div>Датум: <strong>${e(dateStr)}</strong></div>
    <div>Потпис на подносител: ________________________</div>
  </footer>
</article>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="mk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>CivicAI — Пакет официјални подготвителни обрасци (${e(entityLabel)})</title>
<style>
  *{box-sizing:border-box}
  body{font-family:"IBM Plex Sans",Arial,sans-serif;background:#f4f1ea;color:#18181b;margin:0;padding:24px;line-height:1.45}
  .sheet{background:#fffdf9;max-width:210mm;margin:0 auto 28px;padding:16mm 16mm 14mm;border:1px solid #d6d0c4;box-shadow:0 8px 24px rgba(0,0,0,.06);break-after:page}
  .sheet:last-child{break-after:auto}
  .draft-banner{font-size:11px;color:#7c2d12;background:#fef3c7;border:1px dashed #d97706;padding:5px 10px;border-radius:6px;margin-bottom:12px}
  .crm-header{display:flex;justify-content:space-between;align-items:center;border-bottom:2.5px solid #991b1b;padding-bottom:8px;margin-bottom:10px}
  .crm-brand{display:flex;align-items:center;gap:10px}
  .crm-diamond{width:32px;height:32px;background:#991b1b;color:#fff;transform:rotate(45deg);display:grid;place-items:center;font-weight:700;font-size:11px}
  .crm-diamond span{transform:rotate(-45deg)}
  .crm-org{font-weight:800;font-size:12.5px;letter-spacing:.03em}
  .crm-url{font-size:10.5px;color:#57534e}
  .crm-code{font-weight:800;font-size:16px;color:#991b1b;border:2px solid #991b1b;padding:3px 10px;border-radius:6px}
  .crm-main-title{font-size:13.5px;text-align:center;font-weight:800;margin:8px 0 12px}
  .crm-box{border:1.5px solid #292524;border-radius:10px;padding:8px 11px;margin-bottom:9px}
  .crm-sec-title{font-size:11.5px;font-weight:700;color:#991b1b;margin-bottom:6px;text-transform:uppercase}
  .grid-2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .grid-3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
  label{display:block;font-size:10px;color:#57534e;margin-bottom:2px}
  .cell-val{font-size:12px;font-weight:600;border-bottom:1px solid #a8a29e;padding:2px 4px;min-height:20px}
  .empty-line{color:#a8a29e;font-weight:400}
  .row-embg{display:flex;align-items:center;gap:10px;margin:7px 0}
  .embg-strip{display:inline-grid;grid-template-columns:repeat(13,20px);border:1.5px solid #292524}
  .embg-cell{height:22px;display:grid;place-items:center;font-family:monospace;font-weight:700;font-size:12px;border-right:1px solid #78716c}
  .embg-cell:last-child{border-right:0}
  .checks-row{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;font-weight:600}
  .serif-sheet{font-family:"Source Serif 4",Georgia,serif;line-height:1.65}
  .legal-preamble{font-size:13px;text-align:justify}
  .decision-heading{text-align:center;font-size:22px;letter-spacing:.28em;margin:16px 0 4px}
  .decision-sub{text-align:center;font-size:13.5px;text-transform:uppercase;margin:0 0 18px}
  .article-block{margin-bottom:14px;font-size:13px;text-align:justify}
  .article-num{text-align:center;font-weight:700;margin-bottom:4px}
  .article-num.spaced{letter-spacing:.22em}
  .rdo-header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #262626;padding-bottom:10px;margin-bottom:12px}
  .rdo-pill{display:inline-block;background:#262626;color:#fff;font-weight:800;font-size:13px;padding:3px 10px;border-radius:4px;margin-bottom:4px}
  .rdo-ministry{font-size:10.5px;color:#525252}
  .rdo-agency{font-size:14px;font-weight:800}
  .rdo-title{font-size:14px;margin:4px 0 0}
  .stamp-box{border:1.5px solid #262626;padding:8px 12px;font-size:10.5px;text-align:center;min-width:155px;min-height:58px}
  .rdo-table{width:100%;border-collapse:collapse;font-size:12px}
  .rdo-table td{border:1px solid #404040;padding:6px 9px}
  .rdo-lbl{background:#262626;color:#fff;font-weight:700;width:31%}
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
  .ahv-law-note{margin-top:10px;font-size:11px;background:#f0fdf4;border:1px solid #86efac;padding:8px 10px;border-radius:6px}
  .sig-footer{margin-top:18px;padding-top:10px;display:flex;justify-content:space-between;align-items:flex-end;font-size:12px}
  @page{size:A4;margin:12mm}
  @media print{body{background:#fff;padding:0}.sheet{box-shadow:none;border:0;margin:0;padding:4mm;max-width:none}}
</style>
</head>
<body>
${pagesHtml}
</body>
</html>`;
}
