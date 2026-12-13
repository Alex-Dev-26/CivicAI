import { hasNewbornAid, type NewbornCompilationConfig, type NewbornDocumentId } from "@/lib/newborn-documents";

/**
 * Personal plan for the Новороденче studio: real deadline dates from the birth date,
 * visits grouped by institution, and a calendar (.ics) export.
 *
 * Only deadlines that are anchored to the birth date in the verified `novorodence`
 * data get a date. Everything else stays relative, so nothing is invented.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Accepts дд.мм.гггг (also d.m.yyyy, with / or -) and ISO yyyy-mm-dd. Returns a UTC date or null. */
export function parseBirthDate(raw: string | undefined): Date | null {
  const text = (raw ?? "").trim();
  if (!text) return null;
  let y: number;
  let m: number;
  let d: number;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  const local = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})\.?$/.exec(text);
  if (iso) {
    y = Number(iso[1]);
    m = Number(iso[2]);
    d = Number(iso[3]);
  } else if (local) {
    d = Number(local[1]);
    m = Number(local[2]);
    y = Number(local[3]);
  } else {
    return null;
  }
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return date;
}

export function toLocalDateString(date: Date): string {
  return `${String(date.getUTCDate()).padStart(2, "0")}.${String(date.getUTCMonth() + 1).padStart(2, "0")}.${date.getUTCFullYear()}`;
}

export function toIsoDateString(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Adds calendar months; clamps to the last day of the month (31.01 + 1 month = 28/29.02). */
export function addMonths(date: Date, months: number): Date {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return target;
}

export function startOfTodayUtc(now = new Date()): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export type DeadlineStatus = "overdue" | "soon" | "upcoming";

export type PlanDeadline = {
  id: string;
  docId: NewbornDocumentId | null;
  title: string;
  date: Date;
  kind: "deadline" | "reminder";
  note: string;
  overdueNote: string;
};

export type DatedPlanDeadline = PlanDeadline & { daysLeft: number; status: DeadlineStatus };

/** Deadlines with a date, all anchored to the birth date (verified in life-events.ts). */
export function buildNewbornDeadlines(birth: Date, includeAid = true): PlanDeadline[] {
  const deadlines: PlanDeadline[] = [
    {
      id: "uvmk-30",
      docId: "uvmk-upis",
      title: "Пријава на раѓањето и личното име (УВМК)",
      date: addDays(birth, 30),
      kind: "deadline",
      note: "Рок од 30 дена од раѓањето (Закон за матичната евиденција).",
      overdueNote: "Рокот од 30 дена помина. До 45-тиот ден уписот е сè уште право; проверете во УВМК.",
    },
    {
      id: "uvmk-45",
      docId: "uvmk-upis",
      title: "Последен ден за упис без решение (УВМК)",
      date: addDays(birth, 45),
      kind: "deadline",
      note: "По 45 дена за уписот е потребно решение.",
      overdueNote: "Поминаа 45 дена: за уписот сега е потребно решение. Обратете се во УВМК.",
    },
    {
      id: "csr-3m",
      docId: "csr-pomosh",
      title: "Барање за еднократна помош за новороденче (ЦСР)",
      date: addMonths(birth, 3),
      kind: "deadline",
      note: "Најдоцна 3 месеци од раѓањето; решение во рок од 30 дена.",
      overdueNote: "Рокот од 3 месеци за еднократната помош помина.",
    },
    ...[3, 6, 9].map((month) => ({
      id: `checkup-${month}m`,
      docId: null,
      title: `Систематски преглед кај педијатар (${month}. месец)`,
      date: addMonths(birth, month),
      kind: "reminder" as const,
      note: "Потсетник: педијатарот ги прави систематските прегледи во 3, 6 и 9 месец. Закажете термин.",
      overdueNote: "Ако прегледот не е направен, закажете термин кај педијатарот.",
    })),
  ];
  return includeAid ? deadlines : deadlines.filter((d) => d.docId !== "csr-pomosh");
}

export function withStatus(deadlines: PlanDeadline[], today: Date, soonDays = 7): DatedPlanDeadline[] {
  return deadlines.map((d) => {
    const daysLeft = Math.round((d.date.getTime() - today.getTime()) / DAY_MS);
    const status: DeadlineStatus = daysLeft < 0 ? "overdue" : daysLeft <= soonDays ? "soon" : "upcoming";
    return { ...d, daysLeft, status };
  });
}

export function describeDaysLeft(daysLeft: number): string {
  if (daysLeft < 0) return `поминат пред ${-daysLeft} ${-daysLeft === 1 ? "ден" : "дена"}`;
  if (daysLeft === 0) return "денес е последниот ден";
  return `уште ${daysLeft} ${daysLeft === 1 ? "ден" : "дена"}`;
}

/** Relative deadlines that cannot honestly be turned into a date. */
export const RELATIVE_DEADLINES: Partial<Record<NewbornDocumentId, string>> = {
  "fzo-zo1": "8 дена од стекнување својство на осигурено лице (по уписот во УВМК).",
  "fzo-pediatar": "Нема пропишан рок; по здравственото осигурување на детето.",
  "fzo-porodilno": "Рокот за поднесување не е потврден од официјален извор; прашајте во ФЗО.",
  "mvr-pasosh": "Нема рок; само кога детето треба да патува.",
};

/** The dated deadline that belongs on a document's paper (the earliest one still relevant). */
export function getDocumentDeadline(
  docId: NewbornDocumentId,
  birth: Date | null,
  today: Date,
): DatedPlanDeadline | null {
  if (!birth) return null;
  const forDoc = withStatus(
    buildNewbornDeadlines(birth).filter((d) => d.docId === docId && d.kind === "deadline"),
    today,
  );
  return forDoc.find((d) => d.status !== "overdue") ?? forDoc[forDoc.length - 1] ?? null;
}

export type NewbornVisit = {
  id: string;
  place: string;
  docIds: NewbornDocumentId[];
  bring: string[];
  tip: string;
};

/**
 * Visits grouped by place, in dependency order: the birth certificate and ЕМБГ
 * from УВМК are needed before ФЗО, the pediatrician and the passport.
 */
export function buildNewbornVisits(config: NewbornCompilationConfig): NewbornVisit[] {
  const marital = config.union === "marital";
  const visits: NewbornVisit[] = [
    {
      id: "uvmk",
      place: "УВМК — матична служба во подрачјето на породилиштето",
      docIds: ["uvmk-upis"],
      bring: [
        "Лични документи на двајцата родители",
        ...(marital
          ? ["Извод од матична книга на венчани"]
          : ["Изводи од матична книга на родени за родителите", "Изјава за признавање татковство (таткото)"]),
        "150 ден. (100 ден. такса + 50 ден. за извод, ПП50)",
      ],
      tip: "Прво оваа посета: изводот и ЕМБГ на детето се потребни за сите следни чекори.",
    },
    {
      id: "fzo",
      place: "ФЗО — подрачна служба",
      docIds: config.employedParent ? ["fzo-zo1", "fzo-porodilno"] : ["fzo-zo1"],
      bring: [
        "Пријава ЗО-1 и ЕЗБО на осигурениот родител",
        "Извод од матична книга на родени за детето",
        ...(config.employedParent
          ? ["Барање Н2 и извештај за привремена спреченост за работа (ИСР) од избран лекар"]
          : []),
      ],
      tip: config.employedParent
        ? "ЗО-1 и Н2 се во иста служба: поднесете ги во една посета."
        : "По оваа посета детето е осигурено и може да избере педијатар.",
    },
    {
      id: "pediatar",
      place: "Педијатар — ординација на избраниот лекар",
      docIds: ["fzo-pediatar"],
      bring: [
        "Испечатена електронска изјава од порталот на ФЗО (потпишуваат родителот и педијатарот)",
        "Мајчина книшка и документација од породилиштето",
      ],
      tip: "Изборот е можен откако детето е здравствено осигурено.",
    },
    {
      id: "csr",
      place: "Центар за социјална работа",
      docIds: ["csr-pomosh"],
      bring: ["Барање", "Лична карта", "Мајчина книшка"],
      tip: "Изводот за детето Центарот го прибавува сам, не мора да носите копија.",
    },
  ];
  if (config.needsPassport) {
    visits.push({
      id: "mvr",
      place: "МВР — шалтер за патни исправи",
      docIds: ["mvr-pasosh"],
      bring: ["Извод од матична книга на родени (фотокопија е прифатлива)", "Детето лично", "1.600 ден. (редовна постапка)"],
      tip: "Може по уписот во УВМК, кога детето треба да патува.",
    });
  }
  return hasNewbornAid(config) ? visits : visits.filter((v) => v.id !== "csr");
}

function icsEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

/** RFC 5545 line folding: max 75 bytes per line, never splitting a Cyrillic character. */
function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (bytes + size > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

function icsDate(date: Date): string {
  return toIsoDateString(date).replace(/-/g, "");
}

/**
 * Calendar file with all-day events and a reminder 3 days before each.
 * Deliberately contains NO child name, ЕМБГ or other personal data.
 */
export function buildNewbornCalendarIcs(birth: Date, now = new Date(), includeAid = true): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const events = buildNewbornDeadlines(birth, includeAid).map((d) =>
    [
      "BEGIN:VEVENT",
      `UID:civicai-novorodence-${d.id}-${icsDate(birth)}@civicai`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(d.date)}`,
      `DTEND;VALUE=DATE:${icsDate(addDays(d.date, 1))}`,
      `SUMMARY:${icsEscape(`CivicAI · ${d.title}`)}`,
      `DESCRIPTION:${icsEscape(`${d.note} Проверете кај институцијата пред поднесување.`)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsEscape(d.title)}`,
      "TRIGGER:-P3D",
      "END:VALARM",
      "END:VEVENT",
    ]
      .map(foldIcsLine)
      .join("\r\n"),
  );
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CivicAI//Novorodence//MK",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
