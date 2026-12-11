import { z } from "zod";
import type { CitizenProfileData } from "@/lib/citizen-profile";
import { sanitizeCitizenText } from "@/lib/privacy";

export type ProfileFieldItem = { id: string; fieldKey?: keyof CitizenProfileData; label: string; value: string; sensitive?: boolean };
export type ProfileSection = { id: string; title: string; items: ProfileFieldItem[] };
export type ProfileUpdate = { section_title: string; label: string; value: string; field_key: string | null };

export const PROFILE_KEYS = ["firstName", "lastName", "fullName", "embg", "citizenship", "occupation", "street", "houseNumber", "entrance", "apartment", "address", "city", "postalCode", "municipality", "country", "phone", "email", "website", "companyName", "shortName", "companyStreet", "companyHouseNumber", "companyCity", "companyMunicipality", "companyAddress", "nkdCode", "activity", "foundingCapital", "capitalCurrency", "bankName", "bankAccount", "accountantName", "accountantEmbg", "coFounders", "coFounderEmbg", "coFounderShare", "estimatedTurnover", "startDate", "facilityType", "facilitySizeM2", "facilityCapacity", "taxNumberEdb", "companyEmbs", "changeDescription"] as const satisfies readonly (keyof CitizenProfileData)[];

export const profileUpdateSchema = z.object({ section_title: z.string().min(1).max(80), label: z.string().min(1).max(80), value: z.string().min(1).max(500), field_key: z.enum(PROFILE_KEYS).nullable() });
export function safeProfileUpdates(input: unknown): ProfileUpdate[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 20).flatMap((raw) => {
    const parsed = profileUpdateSchema.safeParse(raw);
    if (!parsed.success) return [];
    const item = parsed.data;
    if ([item.label, item.value, item.section_title].some((text) => sanitizeCitizenText(text) !== text || text.includes("[ЕМБГ_ЗАШТИТЕН]"))) return [];
    if (item.field_key?.toLowerCase().includes("embg")) return [];
    return [item];
  });
}

export function mergeProfileUpdates(sections: ProfileSection[], updates: ProfileUpdate[]): ProfileSection[] {
  const next = sections.map((section) => ({ ...section, items: section.items.map((item) => ({ ...item })) }));
  for (const update of updates) {
    let section = next.find((s) => s.title === update.section_title);
    if (!section) { section = { id: crypto.randomUUID(), title: update.section_title, items: [] }; next.push(section); }
    const existing = section.items.find((i) => update.field_key ? i.fieldKey === update.field_key : i.label === update.label);
    if (existing) existing.value = update.value;
    else section.items.push({ id: crypto.randomUUID(), label: update.label, value: update.value, ...(update.field_key ? { fieldKey: update.field_key as keyof CitizenProfileData } : {}) });
  }
  return next;
}

export function visibleProfileSections(profile: Partial<CitizenProfileData>, custom: ProfileSection[]): ProfileSection[] {
  const sections = custom.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i, value: i.fieldKey ? profile[i.fieldKey] ?? "" : i.value })).filter((i) => i.value.trim()) }));
  const bound = new Set(sections.flatMap((s) => s.items.map((i) => i.fieldKey)));
  for (const key of PROFILE_KEYS) {
    const value = profile[key];
    if (!value?.trim() || bound.has(key)) continue;
    const company = /^(company|shortName|nkd|activity|founding|capital|bank|accountant|coFounder|estimated|startDate|facility|taxNumber|changeDescription)/.test(key);
    const title = company ? "Податоци за компанија" : "Лични податоци";
    let section = sections.find((s) => s.title === title);
    if (!section) { section = { id: company ? "company" : "personal", title, items: [] }; sections.push(section); }
    section.items.push({ id: key, fieldKey: key, label: PROFILE_LABELS[key] ?? key, value, sensitive: key.toLowerCase().includes("embg") });
  }
  return sections.filter((s) => s.items.length);
}

const PROFILE_LABELS: Partial<Record<keyof CitizenProfileData, string>> = {
  firstName: "Име", lastName: "Презиме", fullName: "Име и презиме", embg: "ЕМБГ", address: "Адреса на живеење", city: "Град", municipality: "Општина", phone: "Телефон", email: "Е-пошта", occupation: "Занимање", companyName: "Назив на бизнис", shortName: "Скратен назив", companyAddress: "Адреса на седиште", activity: "Дејност", bankName: "Деловна банка", foundingCapital: "Основачки влог", capitalCurrency: "Валута", nkdCode: "НКД код", companyCity: "Град на седиште", companyMunicipality: "Општина на седиште", street: "Улица", houseNumber: "Куќен број", companyStreet: "Улица на седиште", companyHouseNumber: "Број на седиште", bankAccount: "Банкарска сметка", citizenship: "Државјанство", postalCode: "Поштенски број", country: "Држава", website: "Веб-страница", entrance: "Влез", apartment: "Стан", accountantName: "Сметководител", accountantEmbg: "ЕМБГ на сметководител", coFounders: "Содружници", coFounderEmbg: "ЕМБГ на содружник", coFounderShare: "Удел на содружник", estimatedTurnover: "Проценет промет", startDate: "Почетен датум", facilityType: "Вид на објект", facilitySizeM2: "Површина", facilityCapacity: "Капацитет", taxNumberEdb: "ЕДБ", companyEmbs: "ЕМБС", changeDescription: "Опис на промена",
};