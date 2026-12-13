import type { CitizenProfileData } from "@/lib/citizen-profile";

/**
 * Новороденче (novorodence) document studio catalogue.
 *
 * Every institution, legal basis, deadline and fee here comes from the verified
 * `novorodence` steps in `src/lib/life-events.ts` (or the official FZO form Н2).
 * These are interactive PREPARATION sheets, not replicas of prescribed forms.
 */

export type NewbornDocumentId =
  | "uvmk-upis"
  | "fzo-zo1"
  | "fzo-pediatar"
  | "csr-pomosh"
  | "fzo-porodilno"
  | "mvr-pasosh";

export type NewbornDocumentTheme =
  | "uvmk-navy"
  | "fzo-blue"
  | "fzo-sky"
  | "csr-plum"
  | "fzo-indigo"
  | "mvr-slate";

/** Parent fields can be auto-filled from the citizen profile. */
export type NewbornParentFieldKey = Extract<
  keyof CitizenProfileData,
  | "fullName"
  | "firstName"
  | "lastName"
  | "embg"
  | "address"
  | "municipality"
  | "city"
  | "phone"
  | "email"
  | "bankAccount"
>;

/** Child fields live ONLY in React state (RAM-only, never saved or previewed). */
export type NewbornChildFieldKey =
  | "childName"
  | "childBirthDate"
  | "childBirthPlace"
  | "childEmbg"
  | "otherParent"
  | "birthOrder"
  | "insuranceNumber";

export type NewbornFieldKey = NewbornParentFieldKey | NewbornChildFieldKey;
export type NewbornValues = Partial<Record<NewbornFieldKey, string>>;

export const NEWBORN_PARENT_FIELDS: NewbornParentFieldKey[] = [
  "fullName",
  "firstName",
  "lastName",
  "embg",
  "address",
  "municipality",
  "city",
  "phone",
  "email",
  "bankAccount",
];

export const NEWBORN_CHILD_FIELDS: NewbornChildFieldKey[] = [
  "childName",
  "childBirthDate",
  "childBirthPlace",
  "childEmbg",
  "otherParent",
  "birthOrder",
  "insuranceNumber",
];

export type NewbornUnionType = "marital" | "extramarital";

/** "third" means third or later. */
export type NewbornBirthOrder = "first" | "second" | "third";

export type NewbornCompilationConfig = {
  birthOrder: NewbornBirthOrder;
  union: NewbornUnionType;
  employedParent: boolean;
  needsPassport: boolean;
};

export const DEFAULT_NEWBORN_CONFIG: NewbornCompilationConfig = {
  birthOrder: "first",
  union: "marital",
  employedParent: false,
  needsPassport: false,
};

export const NEWBORN_BIRTH_ORDER_OPTIONS: { id: NewbornBirthOrder; label: string }[] = [
  { id: "first", label: "Прво" },
  { id: "second", label: "Второ" },
  { id: "third", label: "Трето или повеќе" },
];

/** The one-off aid is only for the first and second live-born child (see life-events.ts). */
export function hasNewbornAid(config: NewbornCompilationConfig) {
  return config.birthOrder !== "third";
}

export function orderForNewbornChoice(key: string): NewbornBirthOrder | undefined {
  if (key === "csr-order-first") return "first";
  if (key === "csr-order-second") return "second";
  return undefined;
}

export const NEWBORN_UNION_OPTIONS: { id: NewbornUnionType; label: string; tagline: string }[] = [
  {
    id: "marital",
    label: "Брачна заедница",
    tagline: "Се приложува извод од матична книга на венчани.",
  },
  {
    id: "extramarital",
    label: "Вонбрачна заедница",
    tagline: "Изводи за родителите и изјава за признавање татковство.",
  },
];

export type NewbornDocumentSpec = {
  id: NewbornDocumentId;
  codeBadge: string;
  thumbnailLabel: string;
  shortTitle: string;
  officialTitle: string;
  institution: string;
  institutionShort: string;
  legalBasis: string;
  deadline: string;
  fee: string;
  theme: NewbornDocumentTheme;
  sourceUrl: string;
  fields: NewbornFieldKey[];
};

const parentCore: NewbornFieldKey[] = ["firstName", "lastName", "embg", "address", "municipality", "phone"];

export const NEWBORN_DOCUMENT_CATALOG: Record<NewbornDocumentId, NewbornDocumentSpec> = {
  "uvmk-upis": {
    id: "uvmk-upis",
    codeBadge: "УВМК · Упис",
    thumbnailLabel: "Упис",
    shortTitle: "Упис во матична книга на родени",
    officialTitle: "ПРИЈАВА ЗА УПИС ВО МАТИЧНА КНИГА НА РОДЕНИ И БАРАЊЕ ЗА ИЗВОД",
    institution: "УВМК — Управа за водење на матичните книги",
    institutionShort: "УВМК",
    legalBasis: "Закон за матичната евиденција, чл. 4-а, 6, 9 и 22",
    deadline:
      "Пријава на раѓање и лично име: 30 дена од раѓањето; упис најдоцна до 45 дена, потоа е потребно решение. Изводот се издава во рок од 15 дена.",
    fee: "150 ден. (100 ден. административна такса + 50 ден. за извод, ПП50)",
    theme: "uvmk-navy",
    sourceUrl: "https://uslugi.gov.mk/service/zapishuvanje-vo-matichna-kniga-na-rodeni-1675",
    fields: [...parentCore, "childName", "childBirthDate", "childBirthPlace", "otherParent"],
  },
  "fzo-zo1": {
    id: "fzo-zo1",
    codeBadge: "ФЗО · ЗО-1",
    thumbnailLabel: "ЗО-1",
    shortTitle: "Здравствено осигурување на дете",
    officialTitle: "ПРИЈАВА ЗА ЗДРАВСТВЕНО ОСИГУРУВАЊЕ НА ДЕТЕ КАКО ЧЛЕН НА СЕМЕЈСТВО",
    institution: "ФЗО — Фонд за здравствено осигурување",
    institutionShort: "ФЗО",
    legalBasis: "Закон за здравственото осигурување · Образец ЗО-1",
    deadline: "8 дена од стекнување својство на осигурено лице (според ФЗО).",
    fee: "Не е потврден износ — проверете кај подрачната служба.",
    theme: "fzo-blue",
    sourceUrl: "https://fzo.org.mk/utvrduvane-steknuvane-na-svojstvo-na-osigureno-lice",
    fields: [...parentCore, "insuranceNumber", "childName", "childBirthDate", "childEmbg"],
  },
  "fzo-pediatar": {
    id: "fzo-pediatar",
    codeBadge: "ФЗО · Педијатар",
    thumbnailLabel: "Педијатар",
    shortTitle: "Избор на матичен педијатар",
    officialTitle: "ИЗЈАВА ЗА ИЗБОР НА МАТИЧЕН ЛЕКАР — ПЕДИЈАТАР ЗА ДЕТЕ",
    institution: "ФЗО — Фонд за здравствено осигурување (избор на лекар)",
    institutionShort: "ФЗО",
    legalBasis: "Правилник за остварување на правата од здравственото осигурување, чл. 16 и 20",
    deadline:
      "Нема пропишан рок; изборот следи по здравственото осигурување на детето и може да се промени најмногу двапати годишно.",
    fee: "Правилникот не наведува надоместок.",
    theme: "fzo-sky",
    sourceUrl:
      "https://fzo.org.mk/sites/default/files/fzo/legislativa/opsti-akti/precisten-tekst-na-pravilnikot-za-pravata03.12.2024.pdf",
    fields: ["firstName", "lastName", "embg", "phone", "insuranceNumber", "childName", "childBirthDate", "childEmbg"],
  },
  "csr-pomosh": {
    id: "csr-pomosh",
    codeBadge: "ЦСР · Помош",
    thumbnailLabel: "Помош",
    shortTitle: "Еднократна помош за новороденче",
    officialTitle: "БАРАЊЕ ЗА ЕДНОКРАТНА ПАРИЧНА ПОМОШ ЗА НОВОРОДЕНЧЕ",
    institution: "МТСП / надлежен Центар за социјална работа",
    institutionShort: "ЦСР",
    legalBasis: "Закон за заштита на децата · право за прво и второ живородено дете",
    deadline: "Најдоцна 3 месеци од денот на раѓањето; решение во рок од 30 дена.",
    fee: "На порталот не е дефиниран надоместок.",
    theme: "csr-plum",
    sourceUrl: "https://uslugi.gov.mk/service/Еднократна-парична-помош-за-новороденче-5457",
    fields: [...parentCore, "bankAccount", "childName", "childBirthDate", "childBirthPlace"],
  },
  "fzo-porodilno": {
    id: "fzo-porodilno",
    codeBadge: "ФЗО · Н2",
    thumbnailLabel: "Н2",
    shortTitle: "Надоместок за мајчинство",
    officialTitle: "БАРАЊЕ ЗА НАДОМЕСТОК НА ПЛАТА ПОРАДИ БРЕМЕНОСТ, РАЃАЊЕ И МАЈЧИНСТВО",
    institution: "ФЗО — Фонд за здравствено осигурување (надоместок на плата)",
    institutionShort: "ФЗО",
    legalBasis: "Закон за здравственото осигурување, чл. 14, 15, 17, 18 и 31 · Образец Н2",
    deadline:
      "ФЗО одлучува во рок од 30 дена од комплетно барање. Рокот за поднесување не е потврден од официјален извор.",
    fee: "Не е потврден износ — проверете кај подрачната служба.",
    theme: "fzo-indigo",
    sourceUrl: "https://fzo.org.mk/osigurenici/obrasci",
    fields: [...parentCore, "insuranceNumber", "bankAccount", "childName", "childBirthDate"],
  },
  "mvr-pasosh": {
    id: "mvr-pasosh",
    codeBadge: "МВР · Пасош",
    thumbnailLabel: "Пасош",
    shortTitle: "Пасош за дете до 4 години",
    officialTitle: "БАРАЊЕ ЗА ИЗДАВАЊЕ ПАТНА ИСПРАВА ЗА ДЕТЕ ДО 4 ГОДИНИ",
    institution: "МВР — Министерство за внатрешни работи",
    institutionShort: "МВР",
    legalBasis: "Закон за патните исправи на државјаните · Закон за матичниот број (чл. 3, 5, 6)",
    deadline: "Само ако детето патува. Потребно е лично присуство на детето.",
    fee: "1.600 ден. редовна постапка (1.500 образец + 100 адм. такса), 6.200 ден. итна",
    theme: "mvr-slate",
    sourceUrl: "https://uvmk.gov.mk/wp-content/uploads/2021/03/Maticen_broj_na_graganinot_92.pdf",
    fields: [...parentCore, "childName", "childBirthDate", "childBirthPlace", "childEmbg"],
  },
};

/** Always: УВМК, ФЗО ЗО-1, педијатар. Conditional: ЦСР (1st/2nd child), ФЗО Н2 and МВР пасош. */
export function compileRequiredNewbornDocuments(config: NewbornCompilationConfig): NewbornDocumentSpec[] {
  const c = NEWBORN_DOCUMENT_CATALOG;
  const docs: NewbornDocumentSpec[] = [c["uvmk-upis"], c["fzo-zo1"], c["fzo-pediatar"]];
  if (hasNewbornAid(config)) docs.push(c["csr-pomosh"]);
  if (config.employedParent) docs.push(c["fzo-porodilno"]);
  if (config.needsPassport) docs.push(c["mvr-pasosh"]);
  return docs;
}

export type NewbornDocumentStats = {
  filledCount: number;
  totalCount: number;
  ghostPreviewCount: number;
  previewableKeys: NewbornFieldKey[];
};

export function getNewbornDocumentStats(
  doc: NewbornDocumentSpec,
  values: NewbornValues,
  previewSource: NewbornValues,
): NewbornDocumentStats {
  let filledCount = 0;
  const previewableKeys: NewbornFieldKey[] = [];
  for (const key of doc.fields) {
    if ((values[key] ?? "").trim()) filledCount += 1;
    else if ((previewSource[key] ?? "").trim()) previewableKeys.push(key);
  }
  return { filledCount, totalCount: doc.fields.length, ghostPreviewCount: previewableKeys.length, previewableKeys };
}

/**
 * Builds ghost suggestions for newborn documents from the citizen's saved profile.
 * Excludes unrelated fields (e.g., company data).
 */
export function buildNewbornPreviewValues(profile: Partial<CitizenProfileData>): NewbornValues {
  const preview: NewbornValues = {};
  const allowed: NewbornFieldKey[] = [...NEWBORN_PARENT_FIELDS, ...NEWBORN_CHILD_FIELDS];
  for (const key of allowed) {
    if (key === "birthOrder") continue;
    const value = (profile[key] ?? "").trim();
    if (value) preview[key] = value;
  }
  return preview;
}

const NEWBORN_EXCLUSIVE_GROUPS = [
  ["uvmk-union-marital", "uvmk-union-extramarital"],
  ["uvmk-place-hospital", "uvmk-place-home"],
  ["zo1-parent-mother", "zo1-parent-father"],
  ["ped-parent-mother", "ped-parent-father"],
  ["csr-order-first", "csr-order-second"],
  ["pas-procedure-regular", "pas-procedure-urgent"],
];

export function getNewbornExclusiveGroup(key: string): string[] | undefined {
  return NEWBORN_EXCLUSIVE_GROUPS.find((group) => group.includes(key));
}

export function updateNewbornChoice(values: Record<string, boolean>, key: string, checked: boolean) {
  const group = getNewbornExclusiveGroup(key);
  if (!group) return { ...values, [key]: checked };
  return { ...values, ...Object.fromEntries(group.map((item) => [item, item === key])) };
}

export function unionForNewbornChoice(key: string): NewbornUnionType | undefined {
  if (key === "uvmk-union-marital") return "marital";
  if (key === "uvmk-union-extramarital") return "extramarital";
  return undefined;
}

export function getDefaultNewbornCheckboxes(config: NewbornCompilationConfig): Record<string, boolean> {
  const marital = config.union === "marital";
  return {
    "uvmk-union-marital": marital,
    "uvmk-union-extramarital": !marital,
    "uvmk-place-hospital": true,
    "uvmk-place-home": false,
    "uvmk-att-id": true,
    "uvmk-att-marriage": marital,
    "uvmk-att-parents-birth": !marital,
    "uvmk-att-paternity": !marital,
    "uvmk-att-foreign": false,
    "uvmk-att-home-birth": false,
    "zo1-parent-mother": true,
    "zo1-parent-father": false,
    "zo1-att-birth": true,
    "ped-parent-mother": true,
    "ped-parent-father": false,
    "ped-att-portal": true,
    "ped-att-booklet": true,
    "csr-order-first": config.birthOrder === "first",
    "csr-order-second": config.birthOrder === "second",
    "csr-att-id": true,
    "csr-att-booklet": true,
    "n2-att-isr": true,
    "n2-att-birth": true,
    "n2-att-adoption": false,
    "n2-att-single-employee": false,
    "pas-procedure-regular": true,
    "pas-procedure-urgent": false,
    "pas-att-birth": true,
    "pas-att-presence": true,
  };
}
