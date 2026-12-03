import { CITIZEN_FIELDS, type LifeEvent } from "@/lib/life-events";

export type CitizenWallet = Record<string, string>;
export type PreparedForm = {
  stepId: string;
  title: string;
  institution: string;
  fields: { label: string; value: string }[];
  requestText: string;
  date: string;
  sourceUrl: string;
};

// Validation is a local completeness check, not verification of identity or eligibility.
export function validateWallet(event: LifeEvent, wallet: CitizenWallet): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of [...CITIZEN_FIELDS, ...event.fields]) {
    const value = (wallet[field.id] ?? "").trim();
    if (field.required && !value) errors[field.id] = "Ова поле е задолжително за подготовката.";
    else if (field.type === "embg" && value && !/^\d{13}$/.test(value)) errors[field.id] = "Внесете точно 13 цифри.";
    else if (field.type === "tel" && value && !/^\+?[\d\s()-]{6,25}$/.test(value)) errors[field.id] = "Проверете го телефонскиот број.";
    else if (field.type === "date" && value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)))) errors[field.id] = "Внесете важечки датум.";
  }
  return errors;
}

export function prepareLifeEventForms(event: LifeEvent, wallet: CitizenWallet, now = new Date()): PreparedForm[] {
  if (Object.keys(validateWallet(event, wallet)).length) throw new Error("Проверете ги задолжителните податоци.");
  const definitions = [...CITIZEN_FIELDS, ...event.fields];
  return event.ordered_steps.map((step) => ({
    stepId: step.id,
    title: step.form_template.title,
    institution: step.institution,
    fields: step.form_template.fields.map((id) => {
      const definition = definitions.find((field) => field.id === id);
      if (!definition) throw new Error(`Unknown template field: ${id}`);
      const value = (wallet[id] ?? "").trim();
      return { label: definition.label, value: definition.type === "date" && value ? value.split("-").reverse().join(".") : value };
    }),
    requestText: step.form_template.request_text,
    date: `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.${now.getFullYear()}`,
    sourceUrl: step.source_url,
  }));
}

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

// A single, offline HTML bundle. No scripts, remote assets, uploads or AI calls.
export function buildFormsHtml(event: LifeEvent, forms: PreparedForm[]): string {
  const e = escapeHtml;
  return `<!doctype html><html lang="mk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(event.title)} — CivicAI</title><style>
body{font-family:Georgia,serif;max-width:190mm;margin:24px auto;line-height:1.6;padding:16px}article{padding:24px 0;break-after:page}article:last-child{break-after:auto}h1{font-size:22px}h2{font-size:18px}dl{display:grid;grid-template-columns:1fr 1fr;gap:10px}dt{font-size:13px}dd{margin:0;overflow-wrap:anywhere;border-bottom:1px solid currentColor;padding-bottom:6px}footer{margin-top:40px;display:flex;justify-content:space-between;gap:24px}small{display:block}a{overflow-wrap:anywhere}@page{size:A4;margin:18mm}@media print{body{margin:0;padding:0}article{padding:0}}
</style></head><body>${forms.map((form) => `<article><small>CivicAI · Подготовка за поднесување — не е официјален образец</small><h2>До: ${e(form.institution)}</h2><h1>${e(form.title)}</h1><dl>${form.fields.map((field) => `<div><dt>${e(field.label)}</dt><dd>${e(field.value || "Не е внесено")}</dd></div>`).join("")}</dl><p>${e(form.requestText)}</p><p>Овој подготвителен документ не го заменува пропишаниот образец, потребните прилози или одлуката на институцијата. Проверете ја точната постапка пред поднесување.</p><small>Официјална информација: <a href="${e(form.sourceUrl)}">${e(form.sourceUrl)}</a></small><footer><span>Датум: ${e(form.date)}</span><span>Потпис: __________________</span></footer></article>`).join("")}</body></html>`;
}