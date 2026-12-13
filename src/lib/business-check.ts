/** Deterministic checks of the business packet. No model or network calls. */
import articles from "@/data/ztd-articles.json";
import {
  LEGAL_TOKEN_MAP,
  TEXT_B_IZJAVA_OSNOVAC_29_32,
  TEXT_C_IZJAVA_UPRAVITEL_32_183,
  TEXT_D_DOGOVOR_OSNOVANJE_DOO,
  foundingStatementTemplate,
} from "@/lib/business-legal-texts";
import type { OfficialDocumentId, OfficialDocumentSpec } from "@/lib/business-documents";
import type { BusinessEntityType } from "@/lib/business-wizard";
import type { CitizenProfileData } from "@/lib/citizen-profile";

type Key = keyof CitizenProfileData;

export type Finding = {
  docId: OfficialDocumentId;
  docLabel: string;
  fieldKey: Key;
  fieldLabel: string;
  message: string;
  article?: { number: string; page: number };
};

const NOT_REQUIRED: ReadonlySet<Key> = new Set(["accountantName"]);
const EMBG_KEYS: ReadonlySet<Key> = new Set(["embg", "managerEmbg", "manager2Embg", "coFounderEmbg"]);

const LABELS: Partial<Record<Key, string>> = {
  lastName: "Презиме", firstName: "Име", fullName: "Име и презиме на основач", phone: "Телефон", email: "Е-пошта",
  street: "Улица на основач", houseNumber: "Куќен број", city: "Место", municipality: "Општина",
  companyName: "Назив на фирмата", shortName: "Скратен назив", companyMunicipality: "Општина на седиште",
  companyCity: "Град на седиште", companyStreet: "Улица на седиште", companyHouseNumber: "Број на седиште",
  companyAddress: "Адреса на седиште", foundingCapital: "Основна главнина", capitalCurrency: "Валута",
  occupation: "Занимање", nkdCode: "НКД шифра", activity: "Дејност", bankName: "Банка",
  startDate: "Почеток на дејност", estimatedTurnover: "Проценет промет", docDate: "Датум",
  facilityType: "Вид на објект", facilitySizeM2: "Површина", facilityCapacity: "Капацитет",
};

export function fieldLabel(key: Key): string {
  const own = LABELS[key];
  if (own) return own;
  const token = Object.values(LEGAL_TOKEN_MAP).find((m) => m.fieldKey === key || m.secondaryFieldKey === key);
  if (!token) return key;
  return token.secondaryFieldKey === key && token.fieldKey !== key ? `${token.label} (2)` : token.label;
}

/** Every field the document actually shows. */
export function documentFields(doc: OfficialDocumentSpec, entityType: BusinessEntityType): Key[] {
  const template = {
    "izjava-osnovanje": foundingStatementTemplate(entityType),
    "izjava-osnovac-29-32": TEXT_B_IZJAVA_OSNOVAC_29_32,
    "izjava-upravitel-32-183": TEXT_C_IZJAVA_UPRAVITEL_32_183,
    "dogovor-osnovanje": TEXT_D_DOGOVOR_OSNOVANJE_DOO,
  }[doc.id as string];
  if (!template) return doc.fields;
  const secondPerson = entityType === "doo" && doc.id !== "dogovor-osnovanje" && doc.id !== "izjava-osnovanje";
  const keys = new Set<Key>();
  for (const [, token] of template.matchAll(/\{([a-z0-9_]+)\}/g)) {
    const meta = LEGAL_TOKEN_MAP[token!];
    if (!meta) continue;
    keys.add(meta.fieldKey);
    if (secondPerson && meta.secondaryFieldKey) keys.add(meta.secondaryFieldKey);
  }
  return [...keys];
}

/** Reads "5.000", "5000 евра" or "2.500,00 EUR". Returns null when there is no number. */
export function parseAmount(value: string): number | null {
  const match = value.match(/\d(?:[\d.  ]*\d)?(?:,\d+)?/);
  if (!match) return null;
  const n = Number(match[0].replace(/[.  ]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

const notEuro = (value: string) => /ден|mkd|usd|долар|\$/i.test(value);

const plain = (value: string) =>
  value
    .toLowerCase()
    .replace(/(^|\s)(ул|улица|бул|булевар|бр|број)(\.|(?=\s))/g, " ")
    .replace(/[^\p{L}\p{N}]/gu, "");

function article(number: string) {
  const found = articles.articles.find((a) => a.article === number);
  return found ? { number, page: found.page } : undefined;
}

export function checkBusinessDocuments(
  docs: OfficialDocumentSpec[],
  entityType: BusinessEntityType,
  values: Partial<CitizenProfileData>,
): Finding[] {
  const findings: Finding[] = [];
  const fields = docs.map((doc) => ({ doc, keys: documentFields(doc, entityType) }));
  const value = (key: Key) => (values[key] ?? "").trim();

  const add = (doc: OfficialDocumentSpec, key: Key, message: string, law?: string) => {
    const ref = law ? article(law) : undefined;
    findings.push({
      docId: doc.id,
      docLabel: doc.shortTitle,
      fieldKey: key,
      fieldLabel: fieldLabel(key),
      message,
      ...(ref ? { article: ref } : {}),
    });
  };
  /** Report a value once for each document that shows it. */
  const addWhereShown = (key: Key, message: string, law?: string) => {
    for (const { doc, keys } of fields) if (keys.includes(key)) add(doc, key, message, law);
  };

  for (const { doc, keys } of fields) {
    for (const key of keys) {
      if (!value(key) && !NOT_REQUIRED.has(key)) add(doc, key, "Полето е празно.");
      else if (value(key) && EMBG_KEYS.has(key) && !/^\d{13}$/.test(value(key))) {
        add(doc, key, "ЕМБГ мора да има точно 13 цифри.");
      }
    }
  }

  if (entityType !== "tp") {
    const pdoo = entityType === "pdoo";
    const law = pdoo ? "172-а" : "172";
    for (const key of ["foundingCapital", "capitalAmount"] as const) {
      const text = key === "foundingCapital" ? `${value(key)} ${value("capitalCurrency")}` : value(key);
      if (!value(key)) continue;
      const amount = parseAmount(text);
      if (notEuro(text) || amount === null) {
        addWhereShown(key, "Износот не може да се провери. Внесете го како број во евра.");
      } else if (pdoo && (amount < 1 || !Number.isInteger(amount))) {
        addWhereShown(key, "Основната главнина кај ПДОО мора да биде најмалку 1 евро, во цел број.", law);
      } else if (!pdoo && (amount < 5000 || amount % 100 !== 0)) {
        addWhereShown(key, "Основната главнина мора да биде најмалку 5.000 евра и делива со 100.", law);
      }
    }
  }

  if (entityType === "doo") {
    const contributionKeys = ["member1Contribution", "member2Contribution"] as const;
    const contributions = contributionKeys.map((key) => (value(key) ? parseAmount(value(key)) : null));
    contributionKeys.forEach((key, i) => {
      const amount = contributions[i];
      if (value(key) && (amount == null || notEuro(value(key)) || amount < 100 || amount % 100 !== 0)) {
        addWhereShown(key, "Влогот мора да биде најмалку 100 евра и делив со 100.", "174");
      }
    });
    const capital = parseAmount(value("capitalAmount") || value("foundingCapital"));
    const [first, second] = contributions;
    if (first != null && second != null && capital != null && first + second !== capital) {
      addWhereShown("member1Contribution", `Влоговите (${first} + ${second}) не се еднакви на основната главнина (${capital}).`);
    }
    const percents = [value("member1Percent"), value("member2Percent")].map(parseAmount);
    if (percents[0] != null && percents[1] != null && Math.abs(percents[0] + percents[1] - 100) > 0.001) {
      addWhereShown("member1Percent", `Уделите даваат ${percents[0] + percents[1]}%, а треба 100%.`);
    }
  }

  // The same fact is written through different fields in different documents.
  const used = new Set(fields.flatMap((f) => f.keys));
  const differ = (key: Key, mine: string, other: string, same: boolean, what: string) => {
    if (!used.has(key) || !mine || !other || same) return;
    const source = fields.find((f) => f.doc.id === "obrazec-po")?.doc.shortTitle ?? "другиот документ";
    addWhereShown(key, `${what} се разликува: тука „${mine}“, а во ${source} „${other}“.`);
  };

  const person = `${value("firstName")} ${value("lastName")}`.trim();
  differ("fullName", value("fullName"), person, plain(value("fullName")) === plain(person), "Основачот");

  const home = `${value("street")} ${value("houseNumber")}`.trim();
  differ("address", value("address"), home, plain(value("address")).includes(plain(home)), "Адресата на основачот");

  const seat = `${value("companyStreet")} ${value("companyHouseNumber")}`.trim();
  differ("companyAddress", value("companyAddress"), seat, plain(value("companyAddress")).includes(plain(seat)), "Седиштето");

  const managerHome = `${value("managerStreet")} ${value("managerHouseNumber")}`.trim();
  if (used.has("managerAddress") && used.has("managerStreet") && managerHome && value("managerAddress") &&
      !plain(value("managerAddress")).includes(plain(managerHome))) {
    addWhereShown("managerAddress", `Адресата на управителот се разликува од „${managerHome}“ во друг документ.`);
  }

  const po = `${value("foundingCapital")} ${value("capitalCurrency")}`.trim();
  if (entityType !== "tp" && value("foundingCapital")) {
    differ("capitalAmount", value("capitalAmount"), po, parseAmount(value("capitalAmount")) === parseAmount(po), "Основната главнина");
  }

  return findings;
}
