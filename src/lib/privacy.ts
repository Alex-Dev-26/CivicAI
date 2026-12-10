// Zero-PII Privacy Shield.
// Personal data is masked in the browser before any text reaches the server, search or the AI.
// The masks are plain labels, so the AI still understands what kind of data was there.

export const EMBG_MASK = "[ЕМБГ_ЗАШТИТЕН]";
export const PHONE_MASK = "[ТЕЛЕФОН_ЗАШТИТЕН]";
export const EMAIL_MASK = "[Е-ПОШТА_ЗАШТИТЕНА]";
export const ACCOUNT_MASK = "[СМЕТКА_ЗАШТИТЕНА]";

export type PersonalDataKind = "embg" | "phone" | "email" | "account";

export const PERSONAL_DATA_LABELS: Record<PersonalDataKind, string> = {
  embg: "ЕМБГ",
  phone: "телефон",
  email: "е-пошта",
  account: "трансакциска сметка",
};

// Order matters: the longest and most specific patterns run first,
// so a bank account is never half-masked as a phone number.
const RULES: { kind: PersonalDataKind; mask: string; pattern: RegExp }[] = [
  // E-mail addresses.
  { kind: "email", mask: EMAIL_MASK, pattern: /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/gu },
  // Transaction account: 15 digits, plain or written as 300-0000000000-12.
  { kind: "account", mask: ACCOUNT_MASK, pattern: /(?<!\d)(?:\d{15}|\d{3}[ -]\d{10}[ -]\d{2})(?!\d)/g },
  // Phones (before ЕМБГ, so 0038970123456 is labelled a phone; it is masked either way): +389 / 00389 / 0 followed by a Macedonian mobile (7x) or landline (2-4x) number.
  {
    kind: "phone",
    mask: PHONE_MASK,
    pattern: /(?<![\d+])(?:(?:\+|00)389[ -/]?|0)(?:7\d|[2-4]\d?)[ -/]?\d{3}[ -/]?\d{3,4}(?!\d)/g,
  },
  // ЕМБГ: exactly 13 digits, plain or split by single spaces / dashes (e.g. 0101 000 456 789).
  // Every 13-digit run is masked even if the checksum fails: a typo is still personal data.
  { kind: "embg", mask: EMBG_MASK, pattern: /(?<![\d-])\d(?:[ -]?\d){12}(?![\d-])/g },
];

// Valid separators inside a 13-digit ЕМБГ are only spaces or dashes; strip them to count digits.
function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function sanitizeCitizenText(text: string): string {
  let result = text;
  for (const rule of RULES) {
    result = result.replace(rule.pattern, (match) =>
      rule.kind === "embg" && digitsOnly(match).length !== 13 ? match : rule.mask,
    );
  }
  return result;
}

export function sanitizeChatHistory<T extends { content: string }>(history: T[]): T[] {
  return history.map((turn) => ({ ...turn, content: sanitizeCitizenText(turn.content) }));
}

// Which kinds of personal data are in the text (used by the shield badge, never sent anywhere).
export function detectPersonalData(text: string): PersonalDataKind[] {
  const found = new Set<PersonalDataKind>();
  let rest = text;
  for (const rule of RULES) {
    rest = rest.replace(rule.pattern, (match) => {
      if (rule.kind === "embg" && digitsOnly(match).length !== 13) return match;
      found.add(rule.kind);
      return rule.mask;
    });
  }
  return [...found];
}

// ЕМБГ control digit (13th digit), the official mod-11 formula:
// K = 11 - ((7(a1+a7) + 6(a2+a8) + 5(a3+a9) + 4(a4+a10) + 3(a5+a11) + 2(a6+a12)) mod 11), and 10 or 11 become 0.
// Used only to warn about a likely typo locally; it never decides whether something is masked.
export function isValidEmbg(value: string): boolean {
  const d = digitsOnly(value);
  if (d.length !== 13 || d.length !== value.replace(/[ -]/g, "").length) return false;
  const digits = [...d].map(Number);
  const a = (i: number) => digits[i] ?? 0;
  const day = a(0) * 10 + a(1);
  const month = a(2) * 10 + a(3);
  if (day < 1 || day > 31 || month < 1 || month > 12) return false;
  const weights = [7, 6, 5, 4, 3, 2];
  const sum = weights.reduce((acc, w, i) => acc + w * (a(i) + a(i + 6)), 0);
  let k = 11 - (sum % 11);
  if (k > 9) k = 0;
  return k === a(12);
}

// Finds 13-digit numbers that look like an ЕМБГ but fail the checksum (for a gentle typo hint).
export function findInvalidEmbgs(text: string): string[] {
  const embgRule = RULES.find((r) => r.kind === "embg")!;
  return (text.match(embgRule.pattern) ?? []).filter((m) => digitsOnly(m).length === 13 && !isValidEmbg(m));
}
