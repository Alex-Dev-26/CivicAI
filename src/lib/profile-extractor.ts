import type { CitizenProfileData } from "@/lib/citizen-profile";

export type ExtractedProfileChip = {
  key: keyof CitizenProfileData;
  label: string;
  value: string;
  displayValue: string;
};

export type ProfileExtractionResult = {
  fields: Partial<CitizenProfileData>;
  chips: ExtractedProfileChip[];
};

const FIELD_LABELS: Partial<Record<keyof CitizenProfileData, string>> = {
  fullName: "Име и презиме",
  embg: "ЕМБГ",
  address: "Адреса",
  municipality: "Општина",
  city: "Град",
  phone: "Телефон",
  email: "Е-пошта",
  companyName: "Назив на фирма",
};

function maskEmbgForChip(embg: string): string {
  if (embg.length !== 13) return embg;
  return `${embg.slice(0, 4)}•••••••${embg.slice(11)}`;
}

/**
 * Local browser-only extractor for citizen attributes typed or OCR-scanned into Chat.
 * Runs BEFORE sanitizeCitizenText() redacts EMBG for the LLM — raw PII never goes to AI.
 */
export function extractCitizenFieldsFromMessage(
  rawText: string,
  existingProfile: Partial<CitizenProfileData> = {},
): ProfileExtractionResult {
  const text = rawText.trim();
  if (!text) return { fields: {}, chips: [] };

  const detected: Partial<CitizenProfileData> = {};

  // 1. 13-digit Macedonian EMBG
  const embgMatch = /\b(\d{13})\b/.exec(text);
  if (embgMatch?.[1]) {
    detected.embg = embgMatch[1];
  }

  // 2. Email address
  const emailMatch = /\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/.exec(text);
  if (emailMatch?.[1]) {
    detected.email = emailMatch[1];
  }

  // 3. Macedonian phone number (+389 7X XXX XXX or 07X XXX XXX)
  const phoneMatch = /(?:\+389[\s-]?7\d[\s-]?\d{3}[\s-]?\d{3}|\b07\d[\s-]?\d{3}[\s-]?\d{3}\b)/.exec(
    text,
  );
  if (phoneMatch?.[0]) {
    detected.phone = phoneMatch[0].trim();
  }

  // 4. Full Name or First Name (Cyrillic or Latin: "Се викам Марко Петровски", "Се викам Марко", "Моето име е Марко", "Јас сум ...")
  const namePatterns = [
    /(?:се викам|јас сум|име и презиме\s*[:=-]?|моето име е|името ми е)\s+([А-ШЃЌЅЉЊЏЈA-Z][а-шѓќѕљњџјa-z]+(?:\s+[А-ШЃЌЅЉЊЏЈA-Z][а-шѓќѕљњџјa-z]+){0,2})/i,
    /\bmy name is\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i,
  ];
  for (const pattern of namePatterns) {
    const match = pattern.exec(text);
    if (match?.[1]) {
      const captured = match[1].trim();
      const parts = captured.split(/\s+/);
      if (parts.length >= 2) {
        detected.fullName = captured;
        detected.firstName = parts[0]!;
        detected.lastName = parts.slice(1).join(" ");
      } else if (parts[0]) {
        // Single first name (e.g. "Се викам Марко") -> updates firstName & replaces existing first name in fullName
        const existingLast = (existingProfile.lastName ?? "").trim();
        detected.firstName = parts[0];
        detected.fullName = existingLast ? `${parts[0]} ${existingLast}` : parts[0];
      }
      break;
    }
  }

  // 5. Street Address ("адреса: Ул. Партизанска 15", "живеам на Бул. Орце Николов бр. 118", "ул. Македонија 10")
  const addressMatch =
    /(?:адреса(?:\s+на\s+живеење)?\s*[:=-]\s*|живеам\s+на\s+|((?:ул\.|улица|бул\.|булевар)\s+))([А-ШЃЌЅЉЊЏЈа-шѓќѕљњџјA-Za-z0-9.\s/-]{3,42}?\s+(?:бр\.?\s*)?\d+[А-Яа-яA-Za-z0-9/-]*)/i.exec(
      text,
    );
  if (addressMatch) {
    const prefix = (addressMatch[1] ?? "").trim();
    const body = (addressMatch[2] ?? "").trim();
    const combined = `${prefix ? `${prefix} ` : ""}${body}`.replace(/\s+/g, " ").trim();
    if (combined.length >= 5) {
      detected.address = combined;
      const numSplit = /^(.*?)\s+(?:бр\.?\s*)?(\d+[А-Яа-яA-Za-z0-9/-]*)$/i.exec(combined);
      if (numSplit?.[1] && numSplit[2]) {
        detected.street = numSplit[1].trim();
        detected.houseNumber = numSplit[2].trim();
      }
    }
  }

  // 6. Municipality ("општина Карпош", "општина: Центар")
  const municipalityMatch =
    /(?:^|[\s,;.(])општина\s*[:=-]?\s*([А-ШЃЌЅЉЊЏЈA-Z][а-шѓќѕљњџјa-z]+(?:\s+[А-ШЃЌЅЉЊЏЈA-Z][а-шѓќѕљњџјa-z]+)?)/i.exec(
      text,
    );
  if (municipalityMatch?.[1]) {
    detected.municipality = municipalityMatch[1].trim();
  }

  // 7. City ("од Скопје", "град Битола")
  const cityMatch =
    /(?:^|[\s,;.(])(?:град\s*[:=-]?\s*|живеам\s+во\s+|од\s+)(Скопје|Битола|Куманово|Прилеп|Тетово|Велес|Штип|Охрид|Гостивар|Струмица|Кавадарци|Кочани|Кичево|Струга|Гевгелија)(?=$|[\s,;.)!?])/i.exec(
      text,
    );
  if (cityMatch?.[1]) {
    const c = cityMatch[1];
    detected.city = c.charAt(0).toUpperCase() + c.slice(1).toLowerCase();
  }

  // Filter out fields that already have the exact same value in existingProfile
  const newFields: Partial<CitizenProfileData> = {};
  const chips: ExtractedProfileChip[] = [];

  for (const [k, rawVal] of Object.entries(detected) as [keyof CitizenProfileData, string][]) {
    const val = (rawVal ?? "").trim();
    if (!val) continue;
    if ((existingProfile[k] ?? "").trim() === val) continue;
    newFields[k] = val;

    const label = FIELD_LABELS[k];
    if (label) {
      chips.push({
        key: k,
        label,
        value: val,
        displayValue: k === "embg" ? maskEmbgForChip(val) : val,
      });
    }
  }

  return { fields: newFields, chips };
}
