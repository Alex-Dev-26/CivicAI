import { useRef } from "react";
import { Check } from "lucide-react";
import { getExclusiveDocumentGroup } from "@/lib/document-controls";
import type { BusinessEntityType } from "@/lib/business-wizard";
import type { CitizenProfileData } from "@/lib/citizen-profile";
import {
  formatEntitySuffix,
  type OfficialDocumentSpec,
} from "@/lib/business-documents";

type FieldProps = {
  fieldKey: keyof CitizenProfileData;
  label: string;
  values: Partial<CitizenProfileData>;
  previewValues: Partial<CitizenProfileData>;
  recentlyFilledKeys: ReadonlySet<keyof CitizenProfileData>;
  onChange: (key: keyof CitizenProfileData, value: string) => void;
  placeholder?: string | undefined;
  className?: string | undefined;
  inline?: boolean | undefined;
};

/**
 * Caret-only borderless inline document input.
 * - Zero borders, zero focus outlines, zero pop-up boxes when clicked — only the text cursor appears.
 * - Truncates overflowing values/placeholders cleanly with "..." (text-overflow: ellipsis).
 * - Shows AI profile suggestions as clean gray italic placeholder text.
 */
export function ClickableDocField({
  fieldKey,
  label,
  values,
  previewValues,
  recentlyFilledKeys,
  onChange,
  placeholder = "",
  className = "",
  inline = false,
}: FieldProps) {
  const rawValue = values[fieldKey] ?? "";
  const committedTrimmed = rawValue.trim();
  const ghostValue = !committedTrimmed ? (previewValues[fieldKey] ?? "").trim() : "";
  const isRecentlyFilled = recentlyFilledKeys.has(fieldKey);
  const state = committedTrimmed ? "filled" : ghostValue ? "ghost" : "empty";

  if (inline) {
    const displayLen = (rawValue || ghostValue || placeholder || "          ").length;
    const widthCh = Math.min(Math.max(displayLen + 1, 10), 34);
    return (
      <span
        className={`inline-block max-w-[260px] align-baseline border-b border-[#78716c]/55 ${
          isRecentlyFilled ? "bg-emerald-100/70" : ""
        }`}
      >
        <input
          type="text"
          aria-label={label}
          title={rawValue || ghostValue || label}
          data-field-state={state}
          data-ghost-field={ghostValue ? fieldKey : undefined}
          value={rawValue}
          placeholder={ghostValue || placeholder}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          style={{ width: `${widthCh}ch` }}
          className={`max-w-full truncate text-ellipsis whitespace-nowrap border-0 bg-transparent px-0.5 py-0 font-semibold text-[#18181b] caret-[#18181b] shadow-none outline-none ring-0 placeholder:font-normal placeholder:italic placeholder:text-[#78716c]/75 focus:border-0 focus:bg-transparent focus:shadow-none focus:outline-none focus:ring-0 ${className}`}
        />
      </span>
    );
  }

  return (
    <div
      className={`min-w-0 w-full border-b border-[#78716c]/50 py-0.5 transition-colors duration-300 ${
        isRecentlyFilled ? "bg-emerald-100/70" : ""
      }`}
    >
      <input
        type="text"
        aria-label={label}
        title={rawValue || ghostValue || label}
        data-field-state={state}
        data-ghost-field={ghostValue ? fieldKey : undefined}
        value={rawValue}
        placeholder={ghostValue || placeholder}
        onChange={(e) => onChange(fieldKey, e.target.value)}
        className={`block min-w-0 w-full truncate text-ellipsis whitespace-nowrap border-0 bg-transparent p-0 text-[12.5px] font-semibold text-[#18181b] caret-[#18181b] shadow-none outline-none ring-0 placeholder:font-normal placeholder:italic placeholder:text-[#78716c]/75 focus:border-0 focus:bg-transparent focus:shadow-none focus:outline-none focus:ring-0 ${className}`}
      />
    </div>
  );
}

/**
 * 13-cell EMBG digit strip with seamless caret-only editing (no border shift on click).
 */
function ClickableEmbgBoxes({
  fieldKey = "embg",
  label = "ЕМБГ (13 цифри)",
  values,
  previewValues,
  recentlyFilledKeys,
  onChange,
}: {
  fieldKey?: keyof CitizenProfileData | undefined;
  label?: string | undefined;
  values: Partial<CitizenProfileData>;
  previewValues: Partial<CitizenProfileData>;
  recentlyFilledKeys: ReadonlySet<keyof CitizenProfileData>;
  onChange: (key: keyof CitizenProfileData, value: string) => void;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const committed = (values[fieldKey] ?? "").replace(/[^\d ]/g, "").slice(0, 13);
  const ghost = !committed ? (previewValues[fieldKey] ?? "").replace(/[^\d]/g, "").slice(0, 13) : "";
  function put(index: number, digit: string) {
    const chars = Array.from({ length: 13 }, (_, i) => committed[i] ?? " ");
    chars[index] = digit || " ";
    onChange(fieldKey, chars.join("").trimEnd());
  }
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-sm border border-stone-800 bg-white">
      {Array.from({ length: 13 }, (_, index) => (
        <input key={index} ref={(el) => { refs.current[index] = el; }}
          aria-label={`${label} — цифра ${index + 1}`} inputMode="numeric" maxLength={1}
          value={committed[index]?.trim() ?? ""} placeholder={ghost[index] ?? ""}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const digit = e.target.value.replace(/\D/g, "").slice(-1);
            put(index, digit);
            if (digit) refs.current[index + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 13);
            if (!digits) return;
            const chars = Array.from({ length: 13 }, (_, i) => committed[i] ?? " ");
            const start = digits.length === 13 ? 0 : index;
            for (let i = 0; i < digits.length && start + i < 13; i++) chars[start + i] = digits[i]!;
            onChange(fieldKey, chars.join("").trimEnd());
            refs.current[Math.min(start + digits.length, 12)]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault(); refs.current[index + (e.key === "ArrowLeft" ? -1 : 1)]?.focus();
            } else if (e.key === "Backspace") {
              e.preventDefault();
              if (committed[index]?.trim()) put(index, "");
              else { put(Math.max(0, index - 1), ""); refs.current[index - 1]?.focus(); }
            }
          }}
          className="h-6 w-5 min-w-0 border-0 border-r border-stone-400 bg-transparent p-0 text-center font-mono text-xs font-bold text-stone-900 outline-none last:border-r-0 placeholder:font-normal placeholder:text-stone-400 focus:bg-stone-100 sm:w-5.5" />
      ))}
    </div>
  );
}

/**
 * Interactive high-contrast checkbox with pointer cursor (never typing cursor)
 * and solid dark background + white checkmark when selected.
 */
function OfficialCheck({
  checkKey,
  checkedMap,
  defaultChecked = false,
  onToggle,
  label,
}: {
  checkKey: string;
  checkedMap: Record<string, boolean>;
  defaultChecked?: boolean | undefined;
  onToggle: (key: string, next: boolean) => void;
  label: string;
}) {
  const checked = checkedMap[checkKey] ?? defaultChecked;

  return (
    <button
      type="button"
      role={getExclusiveDocumentGroup(checkKey) ? "radio" : "checkbox"}
      aria-checked={checked}
      onClick={() => onToggle(checkKey, getExclusiveDocumentGroup(checkKey) ? true : !checked)}
      className="group inline-flex cursor-pointer select-none items-center gap-1.5 text-left text-[11.5px] font-medium text-[#292524]"
    >
      <span
        className={`grid h-4 w-4 shrink-0 place-items-center rounded-[3px] border-[1.5px] transition-colors ${
          checked
            ? "border-[#18181b] bg-[#18181b] text-white"
            : "border-[#292524] bg-white text-transparent group-hover:bg-stone-100"
        }`}
      >
        <Check className="h-3 w-3 stroke-[3.2]" />
      </span>
      <span className="cursor-pointer select-none leading-tight">{label}</span>
    </button>
  );
}

export function OfficialBusinessFormPaper({
  doc,
  entityType,
  values,
  previewValues,
  checkboxValues = {},
  recentlyFilledKeys,
  onFieldChange,
  onCheckboxChange = () => {},
  dateStr,
}: {
  doc: OfficialDocumentSpec;
  entityType: BusinessEntityType;
  values: Partial<CitizenProfileData>;
  previewValues: Partial<CitizenProfileData>;
  checkboxValues?: Record<string, boolean> | undefined;
  recentlyFilledKeys: ReadonlySet<keyof CitizenProfileData>;
  onFieldChange: (key: keyof CitizenProfileData, value: string) => void;
  onCheckboxChange?: ((key: string, next: boolean) => void) | undefined;
  dateStr: string;
}) {
  const entityLabel = formatEntitySuffix(entityType);
  const shared = { values, previewValues, recentlyFilledKeys, onChange: onFieldChange };
  const checkProps = { checkedMap: checkboxValues, onToggle: onCheckboxChange };

  /* -----------------------------------------------------------------------
   * 1. ЦРРСМ ОБРАЗЕЦ ПО (Founding Application)
   * --------------------------------------------------------------------- */
  if (doc.id === "obrazec-po") {
    return (
      <article className="prepared-form mx-auto w-full max-w-[820px] rounded-md border border-[#d6d0c4] bg-[#fffdf9] p-5 text-[#1c1917] shadow-lg sm:p-9">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b-[2.5px] border-[#991b1b] pb-3">
          <div className="flex items-center gap-3.5">
            <div className="grid h-9 w-9 shrink-0 rotate-45 place-items-center rounded-[3px] bg-[#991b1b] text-white shadow-xs">
              <span className="-rotate-45 text-[11px] font-extrabold tracking-tighter">ЦР</span>
            </div>
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#18181b] sm:text-[13px]">
                ЦЕНТРАЛЕН РЕГИСТАР НА РЕПУБЛИКА СЕВЕРНА МАКЕДОНИЈА
              </p>
              <p className="text-[11px] text-[#57534e]">
                www.crm.com.mk · Едношалтерски систем за е-Регистрација
              </p>
            </div>
          </div>
          <div className="rounded-md border-2 border-[#991b1b] bg-[#991b1b]/5 px-3 py-1 text-base font-extrabold tracking-tight text-[#991b1b]">
            Образец ПО
          </div>
        </header>

        <h3 className="my-3.5 text-center text-xs font-extrabold uppercase leading-snug tracking-wide text-[#18181b] sm:text-[13.5px]">
          {doc.officialTitle}
        </h3>

        {/* Section 1: Подносител */}
        <section className="mb-3 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#e7e5e4] pb-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#991b1b]">
              1. Подносител на пријавата
            </span>
            <div className="flex flex-wrap gap-3">
              <OfficialCheck
                {...checkProps}
                checkKey="po-auth-founder"
                defaultChecked={true}
                label="Овластено лице / Основач"
              />
              <OfficialCheck
                {...checkProps}
                checkKey="po-auth-agent"
                defaultChecked={false}
                label="Регистрационен агент"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Презиме</span>
              <ClickableDocField {...shared} fieldKey="lastName" label="Презиме на подносител" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Име</span>
              <ClickableDocField {...shared} fieldKey="firstName" label="Име на подносител" />
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[10.5px] font-bold uppercase text-[#44403c]">ЕМБГ:</span>
              <ClickableEmbgBoxes {...shared} fieldKey="embg" label="ЕМБГ на подносител" />
            </div>
            <div className="min-w-[180px] flex-1">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Контакт телефон</span>
              <ClickableDocField {...shared} fieldKey="phone" label="Контакт телефон" />
            </div>
          </div>

          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-4">
            <div className="min-w-0 sm:col-span-2">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Улица</span>
              <ClickableDocField {...shared} fieldKey="street" label="Улица на подносител" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Број</span>
              <ClickableDocField {...shared} fieldKey="houseNumber" label="Куќен број" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Место / Општина</span>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 min-w-0">
                <ClickableDocField {...shared} fieldKey="city" label="Место" />
                <span className="text-[#a8a29e]">/</span>
                <ClickableDocField {...shared} fieldKey="municipality" label="Општина" />
              </div>
            </div>
          </div>
        </section>

        {/* Section 2.1: Вид на субјект */}
        <section className="mb-3 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-3">
          <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-[#991b1b]">
            2.1 Вид на субјект на упис во трговскиот регистар
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <OfficialCheck
              {...checkProps}
              checkKey="po-type-tp"
              defaultChecked={entityType === "tp"}
              label="Трговец-поединец (ТП)"
            />
            <OfficialCheck
              {...checkProps}
              checkKey="po-type-dooel"
              defaultChecked={entityType === "dooel"}
              label="ДООЕЛ (1 основач)"
            />
            <OfficialCheck
              {...checkProps}
              checkKey="po-type-doo"
              defaultChecked={entityType === "doo"}
              label="ДОО (2+ содружници)"
            />
            <OfficialCheck {...checkProps} checkKey="po-type-ad" label="Акционерско друштво" />
            <OfficialCheck {...checkProps} checkKey="po-type-jtd" label="Јавно трговско друштво" />
            <OfficialCheck {...checkProps} checkKey="po-type-kd" label="Командитно друштво" />
            <OfficialCheck {...checkProps} checkKey="po-type-branch" label="Подружница" />
            <OfficialCheck {...checkProps} checkKey="po-type-other" label="Друго правно лице" />
          </div>
        </section>

        {/* Section 3–7 */}
        <section className="mb-3 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#e7e5e4] pb-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#991b1b]">
              3–7. Фирма (назив), седиште и основна главнина
            </span>
            <span className="text-[10px] text-[#57534e]">Облик: <strong>{entityLabel}</strong></span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="min-w-0 sm:col-span-2">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">
                3. Назив на фирмата
              </span>
              <ClickableDocField {...shared} fieldKey="companyName" label="Назив на фирмата" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">
                4. Скратен назив (+ {entityLabel})
              </span>
              <ClickableDocField {...shared} fieldKey="shortName" label="Скратен назив" />
            </div>
          </div>

          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-4">
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">6. Општина</span>
              <ClickableDocField {...shared} fieldKey="companyMunicipality" label="Општина на седиште" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Место</span>
              <ClickableDocField {...shared} fieldKey="companyCity" label="Град на седиште" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Улица</span>
              <ClickableDocField {...shared} fieldKey="companyStreet" label="Улица на седиште" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Број</span>
              <ClickableDocField {...shared} fieldKey="companyHouseNumber" label="Број на седиште" />
            </div>
          </div>

          <div className="mt-2.5 grid gap-3 border-t border-[#e7e5e4] pt-2 sm:grid-cols-3">
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">
                5.1 Акт за основање
              </span>
              <p className="truncate pt-1 text-xs font-semibold text-[#292524]">
                {entityType === "tp"
                  ? "Пријава и изјава на ТП"
                  : entityType === "doo"
                    ? "Договор за основање ДОО"
                    : "Изјава за основање ДООЕЛ"}
              </p>
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">
                7. Основна главнина
              </span>
              {entityType === "tp" ? (
                <p className="pt-1 text-xs text-[#57534e]">Не се впишува за ТП</p>
              ) : (
                <ClickableDocField {...shared} fieldKey="foundingCapital" label="Основна главнина" />
              )}
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Валута</span>
              {entityType === "tp" ? (
                <p className="pt-1 text-xs text-[#57534e]">—</p>
              ) : (
                <ClickableDocField {...shared} fieldKey="capitalCurrency" label="Валута на влог" />
              )}
            </div>
          </div>
        </section>

        {/* Section 8 & 9 */}
        <section className="mb-3 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-3">
          <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-[#991b1b]">
            8. Основач(и) и 9.1 Орган на управување / Управител
          </span>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">
                Име и презиме
              </span>
              <div className="grid grid-cols-2 gap-1.5 min-w-0">
                <ClickableDocField {...shared} fieldKey="firstName" label="Име на управител" />
                <ClickableDocField {...shared} fieldKey="lastName" label="Презиме на управител" />
              </div>
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Занимање</span>
              <ClickableDocField {...shared} fieldKey="occupation" label="Занимање на управител" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">Овластување</span>
              <div className="pt-1">
                <OfficialCheck
                  {...checkProps}
                  checkKey="po-scope-unlimited"
                  defaultChecked={true}
                  label="Неограничено"
                />
              </div>
            </div>
          </div>

          {entityType === "doo" && (
            <div className="mt-2.5 grid gap-3 rounded-lg border border-amber-800/25 bg-amber-50/50 p-2.5 sm:grid-cols-3">
              <div className="min-w-0 sm:col-span-2">
                <span className="block text-[10px] font-bold uppercase text-[#991b1b]">
                  8.2 Втор содружник и удел (ДОО)
                </span>
                <ClickableDocField {...shared} fieldKey="coFounders" label="Податоци за втор содружник" />
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase text-[#991b1b]">ЕМБГ на содружник</span>
                <ClickableDocField {...shared} fieldKey="coFounderEmbg" label="ЕМБГ на втор содружник" />
              </div>
            </div>
          )}
        </section>

        {/* Section 10, 15, 16, 17 */}
        <section className="mb-3 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-3">
          <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-[#991b1b]">
            10 / 15. Претежна дејност (НКД), 16. Банка и 17. Контакт
          </span>
          <div className="mb-2 flex flex-wrap gap-4">
            <OfficialCheck
              {...checkProps}
              checkKey="po-nkd-general"
              defaultChecked={true}
              label="Општа клаузула за сите дејности согласно НКД"
            />
            <OfficialCheck
              {...checkProps}
              checkKey="po-foreign-trade"
              defaultChecked={true}
              label="Надворешно-трговски промет"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">15. НКД Шифра</span>
              <ClickableDocField {...shared} fieldKey="nkdCode" label="НКД шифра на дејност" />
            </div>
            <div className="min-w-0 sm:col-span-3">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">
                Назив на претежна дејност
              </span>
              <ClickableDocField {...shared} fieldKey="activity" label="Опис на претежна дејност" />
            </div>
          </div>

          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">
                16. Избор на банка за прва сметка
              </span>
              <ClickableDocField {...shared} fieldKey="bankName" label="Избрана деловна банка" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-medium uppercase text-[#57534e]">
                17. Е-пошта за достава на решение
              </span>
              <ClickableDocField {...shared} fieldKey="email" label="Електронска пошта" />
            </div>
          </div>
        </section>

        {/* Attachments */}
        <section className="rounded-xl border border-[#78716c] bg-[#fafaf9] p-3 text-[11px]">
          <p className="mb-1.5 font-bold uppercase text-[#44403c]">Кон пријавата за упис приложувам:</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            <OfficialCheck
              {...checkProps}
              checkKey="po-att-act"
              defaultChecked={true}
              label="Акт за основање (Изјава / Договор)"
            />
            <OfficialCheck
              {...checkProps}
              checkKey="po-att-zp"
              defaultChecked={true}
              label="Заверен потпис (ЗП образец)"
            />
            <OfficialCheck
              {...checkProps}
              checkKey="po-att-art29"
              defaultChecked={true}
              label="Изјава по член 29 и член 32 од ЗТД"
            />
            <OfficialCheck
              {...checkProps}
              checkKey="po-att-id"
              defaultChecked={true}
              label="Одлука за управител и документ за идентификација"
            />
          </div>
        </section>

        <footer className="mt-5 flex flex-wrap items-end justify-between gap-6 border-t border-[#d6d3d1] pt-3 text-xs text-[#292524]">
          <div>
            <span>Датум: </span>
            <strong>{dateStr} год.</strong>
          </div>
          <div className="text-right">
            <span className="block text-[10.5px] text-[#57534e]">Потпис на подносител:</span>
            <span className="mt-2 inline-block min-w-[200px] border-b border-[#292524] pb-0.5 text-center font-semibold">
              {values.firstName || values.lastName
                ? `${values.firstName ?? ""} ${values.lastName ?? ""}`.trim()
                : " "}
            </span>
          </div>
        </footer>
      </article>
    );
  }

  /* -----------------------------------------------------------------------
   * 2. ОСНОВАЧКИ АКТ — ОДЛУКА ЗА УСВОЈУВАЊЕ НА ИЗЈАВА ЗА ОСНОВАЊЕ (ЗТД)
   * --------------------------------------------------------------------- */
  if (doc.id === "osnovacki-akt") {
    return (
      <article className="prepared-form mx-auto w-full max-w-[820px] rounded-md border border-[#d6d0c4] bg-[#fffdf9] p-6 font-serif text-[#1c1917] shadow-lg sm:p-11">
        <div className="text-[13.5px] leading-relaxed text-[#1c1917]">
          <p className="text-justify">
            Врз основа на <strong>{doc.legalBasis}</strong>, основачот{" "}
            <ClickableDocField
              {...shared}
              inline
              fieldKey="fullName"
              label="Име и презиме на основач"
              placeholder="Име и презиме"
            />{" "}
            со ЕМБГ{" "}
            <ClickableDocField
              {...shared}
              inline
              fieldKey="embg"
              label="ЕМБГ на основач"
              placeholder="ЕМБГ"
            />{" "}
            и адреса на живеење на{" "}
            <ClickableDocField
              {...shared}
              inline
              fieldKey="address"
              label="Адреса на живеење на основач"
              placeholder="Адреса"
            />
            ,{" "}
            <ClickableDocField
              {...shared}
              inline
              fieldKey="city"
              label="Град на основач"
              placeholder="Град"
            />
            {entityType === "doo" && (
              <>
                , заедно со содружникот{" "}
                <ClickableDocField
                  {...shared}
                  inline
                  fieldKey="coFounders"
                  label="Втор содружник"
                  placeholder="Содружник"
                />
              </>
            )}
            , на ден <strong>{dateStr}</strong> година ја донесе следната:
          </p>

          <div className="my-6 text-center">
            <h3 className="text-2xl font-bold tracking-[0.3em] text-[#18181b]">О Д Л У К А</h3>
            <p className="mx-auto mt-1.5 max-w-lg text-xs font-bold uppercase tracking-wider text-[#44403c]">
              {doc.officialTitle}
            </p>
          </div>

          <div className="space-y-4 text-justify">
            <div>
              <p className="mb-1 text-center font-bold">Член 1</p>
              <p>
                Со оваа Одлука се усвојува{" "}
                {entityType === "doo"
                  ? "Договорот за основање на друштво со ограничена одговорност"
                  : entityType === "tp"
                    ? "Изјавата за запишување на трговец-поединец"
                    : "Изјавата за основање на друштво со ограничена одговорност од едно лице"}{" "}
                под деловно име{" "}
                <ClickableDocField
                  {...shared}
                  inline
                  fieldKey="companyName"
                  label="Деловно име на субјектот"
                  placeholder="Назив на фирма"
                />{" "}
                <strong>{entityLabel}</strong>, со седиште на адреса{" "}
                <ClickableDocField
                  {...shared}
                  inline
                  fieldKey="companyAddress"
                  label="Адреса на седиште"
                  placeholder="Адреса на седиште"
                />
                , Општина{" "}
                <ClickableDocField
                  {...shared}
                  inline
                  fieldKey="companyMunicipality"
                  label="Општина на седиште"
                  placeholder="Општина"
                />
                .
              </p>
            </div>

            <div>
              <p className="mb-1 text-center font-bold">Член 2</p>
              <p>
                Претежна дејност на деловниот субјект е:{" "}
                <ClickableDocField
                  {...shared}
                  inline
                  fieldKey="activity"
                  label="Претежна дејност во основачки акт"
                  placeholder="Опис на дејност"
                />
                {entityType !== "tp" && (
                  <>
                    . Основната главнина на друштвото изнесува{" "}
                    <ClickableDocField
                      {...shared}
                      inline
                      fieldKey="foundingCapital"
                      label="Износ на основна главнина"
                      placeholder="5.000"
                    />{" "}
                    <ClickableDocField
                      {...shared}
                      inline
                      fieldKey="capitalCurrency"
                      label="Валута"
                      placeholder="EUR"
                    />{" "}
                    согласно прописите на Законот за трговските друштва
                  </>
                )}
                .
              </p>
            </div>

            <div>
              <p className="mb-1 text-center font-bold">Член 3</p>
              <p>
                За управител односно овластено лице за застапување и претставување на субјектот се именува{" "}
                <ClickableDocField
                  {...shared}
                  inline
                  fieldKey="fullName"
                  label="Именуван управител"
                  placeholder="Име и презиме"
                />
                , со ЕМБГ{" "}
                <ClickableDocField
                  {...shared}
                  inline
                  fieldKey="embg"
                  label="ЕМБГ на управител"
                  placeholder="ЕМБГ"
                />
                , со неограничени овластувања во внатрешниот и надворешниот правен промет. Оваа Одлука влегува
                во сила со денот на нејзиното донесување.
              </p>
            </div>

            <div className="pt-2">
              <p className="mb-1 text-center font-bold tracking-[0.22em]">О б р а з л о ж е н и е</p>
              <p className="text-[13px] text-[#292524]">
                Согласно законските услови за упис во Единствениот трговски регистар што го води Централниот
                регистар на Република Северна Македонија, основачот ги утврди деловното име, седиштето,
                претежната дејност и лицето овластено за застапување, поради што беше одлучено како во
                диспозитивот на оваа Одлука.
              </p>
            </div>
          </div>

          <footer className="mt-10 flex flex-wrap items-end justify-between gap-6 border-t border-[#d6d3d1] pt-4 text-[13px]">
            <div>
              <p>Место и датум:</p>
              <p className="font-bold">
                {(values.city ?? previewValues.city ?? "Скопје").trim()}, {dateStr} година
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wider text-[#57534e]">Основач / Претседавач:</p>
              <div className="mt-5 min-w-[210px] border-b border-[#18181b] pb-1 text-center font-bold">
                {(values.fullName ?? "").trim() || " "}
              </div>
            </div>
          </footer>
        </div>
      </article>
    );
  }

  /* -----------------------------------------------------------------------
   * 3. УЈП-РДО (Taxpayer Registration — Charcoal Left Column Grid)
   * --------------------------------------------------------------------- */
  if (doc.id === "ujp-rdo") {
    const rdoRow = (num: string, title: string, content: React.ReactNode) => (
      <div className="grid grid-cols-1 border-b border-[#404040] last:border-b-0 sm:grid-cols-[210px_1fr]">
        <div className="flex items-center gap-2 bg-[#262626] px-3 py-2 text-[11.5px] font-semibold text-white">
          <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10.5px] font-bold">{num}</span>
          <span>{title}</span>
        </div>
        <div className="min-w-0 bg-white px-3 py-2 text-xs text-[#18181b]">{content}</div>
      </div>
    );

    return (
      <article className="prepared-form mx-auto w-full max-w-[820px] rounded-md border border-[#d6d0c4] bg-[#fffdf9] p-5 text-[#1c1917] shadow-lg sm:p-9">
        <header className="mb-4 flex flex-wrap items-start justify-between gap-4 border-b-4 border-[#262626] pb-3">
          <div>
            <span className="inline-block rounded bg-[#262626] px-2.5 py-1 font-mono text-sm font-extrabold tracking-wide text-white">
              УЈП-РДО
            </span>
            <p className="mt-1.5 text-[11px] font-medium text-[#525252]">
              Република Северна Македонија · Министерство за финансии
            </p>
            <p className="text-sm font-extrabold tracking-wide text-[#171717]">УПРАВА ЗА ЈАВНИ ПРИХОДИ</p>
            <h3 className="mt-1 text-sm font-bold uppercase text-[#262626]">{doc.officialTitle}</h3>
          </div>
          <div className="min-w-[185px] rounded border-[1.5px] border-[#262626] bg-white p-2.5 text-center text-[10.5px] text-[#525252]">
            <p className="font-bold text-[#171717]">Датум и број на прием</p>
            <p className="mt-0.5 text-[9.5px]">(пополнува службено лице на УЈП)</p>
            <div className="mt-3 h-5 border-b border-dotted border-[#a3a3a3]" />
          </div>
        </header>

        <div className="overflow-hidden rounded-md border-[1.5px] border-[#262626]">
          {rdoRow(
            "1.1",
            "Цел на поднесување",
            <div className="flex flex-wrap gap-4 py-0.5">
              <OfficialCheck
                {...checkProps}
                checkKey="rdo-first-reg"
                defaultChecked={true}
                label="Прва регистрација на даночен обврзник"
              />
              <OfficialCheck
                {...checkProps}
                checkKey="rdo-change"
                defaultChecked={false}
                label="Промена / дополнување на податоци"
              />
            </div>,
          )}
          {rdoRow(
            "2.2",
            "Полн назив на субјект",
            <ClickableDocField {...shared} fieldKey="companyName" label="Полн назив во УЈП-РДО" />,
          )}
          {rdoRow(
            "2.3",
            "Скратен назив и форма",
            <div className="flex min-w-0 items-center gap-2">
              <div className="min-w-0 flex-1">
                <ClickableDocField {...shared} fieldKey="shortName" label="Скратен назив во УЈП-РДО" />
              </div>
              <span className="shrink-0 rounded bg-stone-200 px-2 py-0.5 font-bold">{entityLabel}</span>
            </div>,
          )}
          {rdoRow(
            "2.4",
            "Државјанство / Држава",
            <ClickableDocField {...shared} fieldKey="citizenship" label="Државјанство" />,
          )}
          {rdoRow(
            "2.7",
            "Адреса на главно седиште",
            <div className="grid gap-2 sm:grid-cols-4">
              <div className="min-w-0 sm:col-span-2">
                <span className="text-[9.5px] text-[#737373]">Улица и број</span>
                <div className="grid grid-cols-[1fr_60px] gap-1.5 min-w-0">
                  <ClickableDocField {...shared} fieldKey="companyStreet" label="Улица на седиште (УЈП)" />
                  <ClickableDocField {...shared} fieldKey="companyHouseNumber" label="Број (УЈП)" />
                </div>
              </div>
              <div className="min-w-0">
                <span className="text-[9.5px] text-[#737373]">Пошт. број и град</span>
                <div className="grid grid-cols-[52px_1fr] gap-1.5 min-w-0">
                  <ClickableDocField {...shared} fieldKey="postalCode" label="Поштенски број" />
                  <ClickableDocField {...shared} fieldKey="companyCity" label="Град (УЈП)" />
                </div>
              </div>
              <div className="min-w-0">
                <span className="text-[9.5px] text-[#737373]">Општина</span>
                <ClickableDocField {...shared} fieldKey="companyMunicipality" label="Општина (УЈП)" />
              </div>
            </div>,
          )}
          {rdoRow(
            "2.8",
            "Контакт телефон и е-пошта",
            <div className="grid gap-2 sm:grid-cols-2">
              <ClickableDocField {...shared} fieldKey="phone" label="Телефон за УЈП контакт" />
              <ClickableDocField {...shared} fieldKey="email" label="Е-пошта за е-Даноци" />
            </div>,
          )}
          {rdoRow(
            "3.3",
            "Претежна дејност",
            <ClickableDocField {...shared} fieldKey="activity" label="Претежна дејност во УЈП" />,
          )}
          {rdoRow(
            "4.1",
            "Деловна банка и сметка",
            <div className="grid gap-2 sm:grid-cols-2">
              <ClickableDocField {...shared} fieldKey="bankName" label="Банка на трансакциска сметка" />
              <ClickableDocField {...shared} fieldKey="bankAccount" label="Број на жиро-сметка" />
            </div>,
          )}
          {rdoRow(
            "5.1",
            "Управител / Сопственик",
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-[160px] flex-1">
                <ClickableDocField {...shared} fieldKey="fullName" label="Име на управител (УЈП)" />
              </div>
              <ClickableEmbgBoxes {...shared} fieldKey="embg" label="ЕМБГ на управител (УЈП)" />
            </div>,
          )}
          {rdoRow(
            "5.3",
            "Овластен сметководител",
            <ClickableDocField {...shared} fieldKey="accountantName" label="Овластен сметководител" />,
          )}
        </div>

        <footer className="mt-5 flex flex-wrap items-end justify-between gap-6 text-xs text-[#262626]">
          <div>
            Датум на поднесување: <strong>{dateStr}</strong>
          </div>
          <div>М.П. &nbsp;&nbsp;&nbsp; Потпис на овластено лице: ________________________</div>
        </footer>
      </article>
    );
  }

  /* -----------------------------------------------------------------------
   * 4. УЈП ДДВ-01 (VAT Registration — Signature Teal #2B8A82 Grid)
   * --------------------------------------------------------------------- */
  if (doc.id === "ddv-01") {
    return (
      <article className="prepared-form mx-auto w-full max-w-[820px] rounded-md border border-[#d6d0c4] bg-[#fffdf9] p-5 text-[#1c1917] shadow-lg sm:p-9">
        <header className="mb-4 flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-[#2B8A82] pb-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2B8A82]">
              Република Северна Македонија · Управа за јавни приходи
            </p>
            <h3 className="mt-1 text-base font-extrabold uppercase text-[#18181b]">{doc.officialTitle}</h3>
            <p className="mt-0.5 text-[11px] text-[#57534e]">
              Сл. весник на РСМ бр. 279/19 · Законски праг: 2.000.000 денари
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span className="rounded bg-[#2B8A82] px-3.5 py-1 font-mono text-sm font-extrabold text-white shadow-xs">
              ДДВ-01
            </span>
            <div className="min-w-[175px] rounded border border-[#2B8A82] bg-white px-2.5 py-1.5 text-center text-[10px] text-[#2B8A82]">
              Датум и број на прием (УЈП)
            </div>
          </div>
        </header>

        <div className="mb-3 overflow-hidden rounded border border-[#2B8A82]">
          <div className="bg-[#2B8A82] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
            1. Податоци за даночниот обврзник
          </div>
          <div className="divide-y divide-[#2B8A82]/30 bg-white text-xs">
            <div className="grid sm:grid-cols-[220px_1fr]">
              <div className="bg-[#e6f4f2] px-3 py-2 font-semibold text-[#134e4a]">
                Назив / Фирма ({entityLabel})
              </div>
              <div className="min-w-0 px-3 py-1.5">
                <ClickableDocField {...shared} fieldKey="companyName" label="Назив на ДДВ обврзник" />
              </div>
            </div>
            <div className="grid sm:grid-cols-[220px_1fr]">
              <div className="bg-[#e6f4f2] px-3 py-2 font-semibold text-[#134e4a]">Седиште / Адреса</div>
              <div className="min-w-0 px-3 py-1.5">
                <ClickableDocField {...shared} fieldKey="companyAddress" label="Адреса за ДДВ-01" />
              </div>
            </div>
            <div className="grid sm:grid-cols-[220px_1fr]">
              <div className="bg-[#e6f4f2] px-3 py-2 font-semibold text-[#134e4a]">Телефон и е-пошта</div>
              <div className="grid gap-2 px-3 py-1.5 sm:grid-cols-2">
                <ClickableDocField {...shared} fieldKey="phone" label="Телефон за ДДВ-01" />
                <ClickableDocField {...shared} fieldKey="email" label="Е-пошта за ДДВ-01" />
              </div>
            </div>
          </div>
        </div>

        <div className="mb-3 overflow-hidden rounded border border-[#2B8A82]">
          <div className="bg-[#2B8A82] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
            2. Правен основ за регистрација за ДДВ
          </div>
          <div className="flex flex-wrap gap-5 bg-white p-3">
            <OfficialCheck
              {...checkProps}
              checkKey="ddv-voluntary"
              defaultChecked={true}
              label="Доброволна регистрација од почеток на дејност"
            />
            <OfficialCheck
              {...checkProps}
              checkKey="ddv-mandatory"
              defaultChecked={false}
              label="Задолжителна регистрација (промет над 2.000.000 ден.)"
            />
          </div>
        </div>

        <div className="mb-3 overflow-hidden rounded border border-[#2B8A82]">
          <div className="bg-[#2B8A82] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
            3. Податоци за вршење дејност и овластени лица
          </div>
          <div className="divide-y divide-[#2B8A82]/30 bg-white text-xs">
            <div className="grid sm:grid-cols-[220px_1fr]">
              <div className="bg-[#e6f4f2] px-3 py-2 font-semibold text-[#134e4a]">
                Претежна дејност (НКД)
              </div>
              <div className="grid gap-2 px-3 py-1.5 sm:grid-cols-[90px_1fr]">
                <ClickableDocField {...shared} fieldKey="nkdCode" label="НКД шифра (ДДВ-01)" />
                <ClickableDocField {...shared} fieldKey="activity" label="Опис на дејност (ДДВ-01)" />
              </div>
            </div>
            <div className="grid sm:grid-cols-[220px_1fr]">
              <div className="bg-[#e6f4f2] px-3 py-2 font-semibold text-[#134e4a]">
                Датум на почеток и промет
              </div>
              <div className="grid gap-2 px-3 py-1.5 sm:grid-cols-2">
                <div className="min-w-0">
                  <span className="text-[10px] text-[#57534e]">Датум на почеток:</span>
                  <ClickableDocField {...shared} fieldKey="startDate" label="Датум на почеток на дејност" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-[#57534e]">Претпоставен промет (МКД):</span>
                  <ClickableDocField
                    {...shared}
                    fieldKey="estimatedTurnover"
                    label="Претпоставен годишен промет во денари"
                  />
                </div>
              </div>
            </div>
            <div className="grid sm:grid-cols-[220px_1fr]">
              <div className="bg-[#e6f4f2] px-3 py-2 font-semibold text-[#134e4a]">
                Овластен потписник и ЕМБГ
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
                <div className="min-w-[160px] flex-1">
                  <ClickableDocField {...shared} fieldKey="fullName" label="Потписник на ДДВ-01" />
                </div>
                <ClickableEmbgBoxes {...shared} fieldKey="embg" label="ЕМБГ на потписник (ДДВ-01)" />
              </div>
            </div>
            <div className="grid sm:grid-cols-[220px_1fr]">
              <div className="bg-[#e6f4f2] px-3 py-2 font-semibold text-[#134e4a]">
                Сметководствено биро
              </div>
              <div className="min-w-0 px-3 py-1.5">
                <ClickableDocField {...shared} fieldKey="accountantName" label="Сметководител за ДДВ-01" />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded border border-[#2B8A82]/50 bg-[#e6f4f2]/50 px-3 py-2">
          <OfficialCheck
            {...checkProps}
            checkKey="ddv-econsent"
            defaultChecked={true}
            label="Согласност: Согласен сум актите и решенијата од УЈП да се доставуваат по електронски пат преку е-Даноци."
          />
        </div>

        <footer className="mt-5 flex flex-wrap items-end justify-between gap-6 text-xs">
          <div>
            Датум: <strong>{dateStr}</strong>
          </div>
          <div>Потпис на овластено лице: ________________________</div>
        </footer>
      </article>
    );
  }

  /* -----------------------------------------------------------------------
   * 5. АХВ ОБ 8.5-4.2-46в03 (Food Operator & Bakery Registration)
   * --------------------------------------------------------------------- */
  if (doc.id === "ahv-hrana") {
    const ahvRow = (num: string, title: string, content: React.ReactNode) => (
      <div className="grid grid-cols-1 border-b border-emerald-900/25 last:border-b-0 sm:grid-cols-[36px_225px_1fr]">
        <div className="flex items-center justify-center bg-emerald-50/90 py-2 text-xs font-bold text-emerald-950">
          {num}
        </div>
        <div className="flex items-center bg-lime-50/60 px-3 py-2 text-xs font-semibold text-[#1c1917]">
          {title}
        </div>
        <div className="min-w-0 bg-white px-3 py-2 text-xs">{content}</div>
      </div>
    );

    return (
      <article className="prepared-form mx-auto w-full max-w-[820px] rounded-md border border-[#d6d0c4] bg-[#fffdf9] p-5 text-[#1c1917] shadow-lg sm:p-9">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-emerald-800 pb-3">
          <div>
            <p className="text-xs font-extrabold uppercase text-emerald-950">
              ДО: АГЕНЦИЈА ЗА ХРАНА И ВЕТЕРИНАРСТВО НА РЕПУБЛИКА СЕВЕРНА МАКЕДОНИЈА
            </p>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#44403c]">
              <span>Подрачна единица:</span>
              <ClickableDocField
                {...shared}
                inline
                fieldKey="companyMunicipality"
                label="Подрачна единица на АХВ"
                placeholder="Општина"
              />
            </div>
          </div>
          <span className="rounded border border-emerald-800 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold text-emerald-900">
            ОБ 8.5-4.2-46в03
          </span>
        </header>

        <div className="my-4 text-center">
          <h3 className="text-lg font-extrabold tracking-[0.18em] text-[#18181b]">Б А Р А Њ Е</h3>
          <p className="text-xs font-bold uppercase text-[#44403c]">
            за регистрација на објект и оператор со храна
          </p>
        </div>

        <div className="overflow-hidden rounded-md border border-emerald-900/45">
          {ahvRow(
            "1.",
            "Назив на операторот со храна",
            <div className="flex min-w-0 items-center gap-2">
              <div className="min-w-0 flex-1">
                <ClickableDocField {...shared} fieldKey="companyName" label="Назив на оператор со храна" />
              </div>
              <span className="shrink-0 font-bold">{entityLabel}</span>
            </div>,
          )}
          {ahvRow(
            "2.",
            "Адреса на седиштето",
            <ClickableDocField {...shared} fieldKey="companyAddress" label="Седиште на оператор со храна" />,
          )}
          {ahvRow(
            "3.",
            "ЕМБС и Даночен број (ЕДБ)",
            <span className="text-[11.5px] text-[#57534e]">
              По добивање на Решението за упис од ЦРРСМ
            </span>,
          )}
          {ahvRow(
            "4.",
            "Овластено лице за застапување",
            <div className="space-y-1.5">
              <div className="grid gap-2 sm:grid-cols-2">
                <ClickableDocField {...shared} fieldKey="fullName" label="Овластено лице (АХВ)" />
                <ClickableDocField {...shared} fieldKey="address" label="Адреса на овластено лице (АХВ)" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-[#57534e]">ЕМБГ:</span>
                <ClickableEmbgBoxes {...shared} fieldKey="embg" label="ЕМБГ на овластено лице (АХВ)" />
              </div>
            </div>,
          )}
          {ahvRow(
            "5.",
            "Одговорно лице и контакт",
            <div className="grid gap-2 sm:grid-cols-2">
              <ClickableDocField {...shared} fieldKey="phone" label="Контакт телефон за инспекциски надзор" />
              <ClickableDocField {...shared} fieldKey="email" label="Е-пошта на оператор со храна" />
            </div>,
          )}
          {ahvRow(
            "6.",
            "Дејност / Активност со храна",
            <div className="grid gap-2 sm:grid-cols-[85px_1fr]">
              <ClickableDocField {...shared} fieldKey="nkdCode" label="НКД шифра за храна" />
              <ClickableDocField {...shared} fieldKey="activity" label="Опис на дејност со храна" />
            </div>,
          )}
          {ahvRow(
            "7.",
            "Точна адреса на објектот",
            <ClickableDocField {...shared} fieldKey="companyAddress" label="Точна адреса на објектот со храна" />,
          )}
          {ahvRow(
            "8.",
            "Вид на објект, м² и капацитет",
            <div className="grid gap-2 sm:grid-cols-3">
              <ClickableDocField {...shared} fieldKey="facilityType" label="Вид на објект со храна" />
              <ClickableDocField {...shared} fieldKey="facilitySizeM2" label="Површина на објект (м²)" />
              <ClickableDocField {...shared} fieldKey="facilityCapacity" label="Дневен капацитет" />
            </div>,
          )}
        </div>

        <div className="mt-3.5 rounded-md border border-emerald-700/35 bg-emerald-50/75 p-3 text-[11px] leading-relaxed text-emerald-950">
          <p className="font-bold">
            Закон за безбедност на храната (Сл. весник бр. 123/15): Член 45 (НАССР), Член 48/49 (задолжителна регистрација пред промет) и Член 83 (хигиенски минимум).
          </p>
        </div>

        <footer className="mt-5 flex flex-wrap items-end justify-between gap-6 text-xs">
          <div>
            Датум и место: <strong>{dateStr}</strong>
          </div>
          <div>М.П. &nbsp;&nbsp;&nbsp; Овластено лице: ________________________</div>
        </footer>
      </article>
    );
  }

  /* -----------------------------------------------------------------------
   * 6. ЦРРСМ ОБРАЗЕЦ ПП (Registration of Amendments / Changes)
   * --------------------------------------------------------------------- */
  return (
    <article className="prepared-form mx-auto w-full max-w-[820px] rounded-md border border-[#d6d0c4] bg-[#fffdf9] p-5 text-[#1c1917] shadow-lg sm:p-9">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b-[2.5px] border-[#991b1b] pb-3">
        <div className="flex items-center gap-3.5">
          <div className="grid h-9 w-9 shrink-0 rotate-45 place-items-center rounded-[3px] bg-[#991b1b] text-white">
            <span className="-rotate-45 text-[11px] font-extrabold">ЦР</span>
          </div>
          <div>
            <p className="text-xs font-extrabold tracking-wide text-[#18181b] sm:text-[13px]">
              ЦЕНТРАЛЕН РЕГИСТАР НА РЕПУБЛИКА СЕВЕРНА МАКЕДОНИЈА
            </p>
            <p className="text-[11px] text-[#57534e]">www.crm.com.mk · Упис на промена кај субјект</p>
          </div>
        </div>
        <div className="rounded-md border-2 border-[#991b1b] bg-[#991b1b]/5 px-3 py-1 text-base font-extrabold text-[#991b1b]">
          Образец ПП
        </div>
      </header>

      <h3 className="my-3.5 text-center text-xs font-extrabold uppercase tracking-wide text-[#18181b] sm:text-[13.5px]">
        {doc.officialTitle}
      </h3>

      <section className="mb-3 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-3">
        <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-[#991b1b]">
          1. Подносител на пријавата за упис на промена
        </span>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="min-w-0">
            <span className="block text-[10px] uppercase text-[#57534e]">Презиме</span>
            <ClickableDocField {...shared} fieldKey="lastName" label="Презиме (Образец ПП)" />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] uppercase text-[#57534e]">Име</span>
            <ClickableDocField {...shared} fieldKey="firstName" label="Име (Образец ПП)" />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] uppercase text-[#57534e]">Телефон</span>
            <ClickableDocField {...shared} fieldKey="phone" label="Телефон (Образец ПП)" />
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-3">
          <span className="text-[10.5px] font-bold uppercase">ЕМБГ:</span>
          <ClickableEmbgBoxes {...shared} fieldKey="embg" label="ЕМБГ (Образец ПП)" />
        </div>
      </section>

      <section className="mb-3 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-3">
        <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-[#991b1b]">
          2. Субјект на упис и вид на пријавена промена
        </span>
        <div className="mb-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <OfficialCheck
            {...checkProps}
            checkKey="pp-addr"
            defaultChecked={true}
            label="Промена на седиште"
          />
          <OfficialCheck
            {...checkProps}
            checkKey="pp-act"
            defaultChecked={true}
            label="Промена на дејност"
          />
          <OfficialCheck
            {...checkProps}
            checkKey="pp-mgr"
            defaultChecked={false}
            label="Промена на управител"
          />
          <OfficialCheck
            {...checkProps}
            checkKey="pp-cap"
            defaultChecked={false}
            label="Промена на главнина"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <span className="block text-[10px] uppercase text-[#57534e]">Фирма на субјектот ({entityLabel})</span>
            <ClickableDocField {...shared} fieldKey="companyName" label="Фирма кај која се врши промена" />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] uppercase text-[#57534e]">Е-пошта</span>
            <ClickableDocField {...shared} fieldKey="email" label="Е-пошта (Образец ПП)" />
          </div>
        </div>
        <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
          <div className="min-w-0">
            <span className="block text-[10px] uppercase text-[#57534e]">Општина</span>
            <ClickableDocField {...shared} fieldKey="companyMunicipality" label="Нова општина (ПП)" />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] uppercase text-[#57534e]">Нова улица</span>
            <ClickableDocField {...shared} fieldKey="companyStreet" label="Нова улица (ПП)" />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] uppercase text-[#57534e]">Број</span>
            <ClickableDocField {...shared} fieldKey="companyHouseNumber" label="Нов број (ПП)" />
          </div>
        </div>
        <div className="mt-2.5 min-w-0">
          <span className="block text-[10px] uppercase text-[#57534e]">Краток опис на промената</span>
          <ClickableDocField {...shared} fieldKey="changeDescription" label="Опис на промената" />
        </div>
      </section>

      <footer className="mt-5 flex flex-wrap items-end justify-between gap-6 text-xs">
        <div>
          Датум: <strong>{dateStr}</strong>
        </div>
        <div>Потпис на подносител: ________________________</div>
      </footer>
    </article>
  );
}
