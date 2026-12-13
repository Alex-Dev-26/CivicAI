import { useRef, type ReactNode } from "react";
import { Check } from "lucide-react";
import { getExclusiveDocumentGroup } from "@/lib/document-controls";
import type { BusinessEntityType } from "@/lib/business-wizard";
import type { CitizenProfileData } from "@/lib/citizen-profile";
import {
  formatEntitySuffix,
  type OfficialDocumentSpec,
} from "@/lib/business-documents";
import {
  LEGAL_TOKEN_MAP,
  foundingStatementTemplate,
  TEXT_B_IZJAVA_OSNOVAC_29_32,
  TEXT_C_IZJAVA_UPRAVITEL_32_183,
  TEXT_D_DOGOVOR_OSNOVANJE_DOO,
} from "@/lib/business-legal-texts";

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
  minCh?: number | undefined;
};

/**
 * Caret-only borderless inline document input.
 * - Zero borders, zero focus outlines, zero pop-up boxes when clicked — only the text cursor appears.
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
  minCh = 10,
}: FieldProps) {
  const rawValue = values[fieldKey] ?? "";
  const committedTrimmed = rawValue.trim();
  const ghostValue = !committedTrimmed ? (previewValues[fieldKey] ?? "").trim() : "";
  const isRecentlyFilled = recentlyFilledKeys.has(fieldKey);
  const state = committedTrimmed ? "filled" : ghostValue ? "ghost" : "empty";

  if (inline) {
    const displayLen = (rawValue || ghostValue || placeholder || "          ").length;
    const widthCh = Math.min(Math.max(displayLen + 2, minCh), 68);
    return (
      <span
        className={`inline-block max-w-full align-baseline border-b border-[#78716c]/55 ${
          isRecentlyFilled ? "bg-emerald-100/70" : ""
        }`}
      >
        <input
          type="text"
          aria-label={label}
          title={rawValue || ghostValue || label}
          data-field-state={state}
          data-ghost-field={ghostValue ? fieldKey : undefined}
          data-field={fieldKey}
          value={rawValue}
          placeholder={ghostValue || placeholder}
          onFocus={() => {
            if (!committedTrimmed && ghostValue) {
              onChange(fieldKey, ghostValue);
            }
          }}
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
        data-field={fieldKey}
        value={rawValue}
        placeholder={ghostValue || placeholder}
        onFocus={() => {
          if (!committedTrimmed && ghostValue) {
            onChange(fieldKey, ghostValue);
          }
        }}
        onChange={(e) => onChange(fieldKey, e.target.value)}
        className={`block min-w-0 w-full truncate text-ellipsis whitespace-nowrap border-0 bg-transparent p-0 text-[12.5px] font-semibold text-[#18181b] caret-[#18181b] shadow-none outline-none ring-0 placeholder:font-normal placeholder:italic placeholder:text-[#78716c]/75 focus:border-0 focus:bg-transparent focus:shadow-none focus:outline-none focus:ring-0 ${className}`}
      />
    </div>
  );
}

/**
 * 13-cell EMBG digit strip with seamless caret-only editing and clean corner clipping.
 */
function ClickableEmbgBoxes({
  fieldKey = "embg",
  label = "ЕМБГ (13 цифри)",
  values,
  previewValues,
  onChange,
}: {
  fieldKey?: keyof CitizenProfileData | undefined;
  label?: string | undefined;
  values: Partial<CitizenProfileData>;
  previewValues: Partial<CitizenProfileData>;
  recentlyFilledKeys?: ReadonlySet<keyof CitizenProfileData> | undefined;
  onChange: (key: keyof CitizenProfileData, value: string) => void;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const committed = (values[fieldKey] ?? "").replace(/[^\d ]/g, "").slice(0, 13);
  const ghost = !committed ? (previewValues[fieldKey] ?? "").replace(/[^\d]/g, "").slice(0, 13) : "";
  const latestRef = useRef(committed);
  latestRef.current = committed;

  function emit(next: string) {
    latestRef.current = next;
    onChange(fieldKey, next);
  }

  function put(index: number, digit: string) {
    const chars = Array.from({ length: 13 }, (_, i) => latestRef.current[i] ?? " ");
    chars[index] = digit || " ";
    emit(chars.join("").trimEnd());
  }

  return (
    <div
      role="group"
      aria-label={label}
      data-field={fieldKey}
      className="inline-flex overflow-hidden rounded-[4px] border border-stone-800 bg-white"
    >
      {Array.from({ length: 13 }, (_, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          aria-label={`${label} — цифра ${index + 1}`}
          inputMode="numeric"
          maxLength={1}
          value={committed[index]?.trim() ?? ""}
          placeholder={ghost[index] ?? ""}
          onFocus={(e) => {
            if (!latestRef.current.trim() && ghost) {
              emit(ghost);
            }
            e.target.select();
          }}
          onChange={(e) => {
            const digit = e.target.value.replace(/\D/g, "").slice(-1);
            put(index, digit);
            if (digit) refs.current[index + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 13);
            if (!digits) return;
            const chars = Array.from({ length: 13 }, (_, i) => latestRef.current[i] ?? " ");
            const start = digits.length === 13 ? 0 : index;
            for (let i = 0; i < digits.length && start + i < 13; i++) chars[start + i] = digits[i]!;
            emit(chars.join("").trimEnd());
            refs.current[Math.min(start + digits.length, 12)]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              refs.current[index + (e.key === "ArrowLeft" ? -1 : 1)]?.focus();
            } else if (e.key === "Backspace") {
              e.preventDefault();
              if (latestRef.current[index]?.trim()) put(index, "");
              else {
                put(Math.max(0, index - 1), "");
                refs.current[index - 1]?.focus();
              }
            }
          }}
          className="h-6 w-5 min-w-0 rounded-none border-0 border-r border-stone-400 bg-transparent p-0 text-center font-mono text-xs font-bold text-stone-900 outline-none last:border-r-0 placeholder:font-normal placeholder:text-stone-400 focus:bg-stone-100 sm:w-5.5"
        />
      ))}
    </div>
  );
}

/**
 * Interactive high-contrast checkbox with pointer cursor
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
      className="group inline-flex cursor-pointer items-center gap-1.5 text-left text-[11.5px] font-medium text-[#292524]"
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
      <span className="cursor-pointer leading-tight">{label}</span>
    </button>
  );
}

type SharedFormInputProps = {
  values: Partial<CitizenProfileData>;
  previewValues: Partial<CitizenProfileData>;
  recentlyFilledKeys: ReadonlySet<keyof CitizenProfileData>;
  onChange: (key: keyof CitizenProfileData, value: string) => void;
};

function isCenteredLegalHeading(trimmed: string): boolean {
  if (
    trimmed === "ИЗЈАВА" ||
    trimmed === "ДОГОВОР ЗА ОСНОВАЊЕ" ||
    trimmed === "на" ||
    trimmed.startsWith("ЗА ОСНОВАЊЕ НА ") ||
    trimmed.startsWith("Друштвото {firm_name}, ДОО Скопје") ||
    trimmed === "Управител на Друштвото"
  ) {
    return true;
  }
  if (/^Член\s+\d+$/.test(trimmed)) return true;
  if (/^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|Х|ХI)\s+[А-ЯЃЌЅЉЊЏЈ\s]+$/.test(trimmed)) return true;
  return false;
}

/**
 * Shared component for all text documents (Изјави and Договор за основање).
 * - Renders official verbatim templates without rewriting, shortening, or adding clauses.
 * - Replaces every {token} with an inline editable field bound to shared data.
 * - Where no official text is supplied (e.g., ТП Изјава по чл. 29), shows headings and a placeholder.
 */
function LegalTextDocumentPaper({
  template,
  shared,
  useSecondaryPerson = false,
  pageBadge,
  notice,
  placeholderDoc,
  className = "",
}: {
  template?: string | undefined;
  shared: SharedFormInputProps;
  useSecondaryPerson?: boolean | undefined;
  pageBadge?: string | undefined;
  notice?: string | undefined;
  placeholderDoc?: {
    heading: string;
    subtitle: string;
    placeholderNote: string;
    entityLabel: string;
  } | undefined;
  className?: string | undefined;
}) {
  function renderLineWithTokens(line: string, lineIdx: number): ReactNode[] {
    const parts: ReactNode[] = [];
    const regex = /\{([a-z0-9_]+)\}/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const tokenName = match[1]!;
      const meta = LEGAL_TOKEN_MAP[tokenName];
      if (meta) {
        const key = useSecondaryPerson && meta.secondaryFieldKey ? meta.secondaryFieldKey : meta.fieldKey;
        const labelSuffix = useSecondaryPerson ? " (2)" : "";
        parts.push(
          <ClickableDocField
            key={`${lineIdx}-${match.index}-${tokenName}`}
            {...shared}
            inline
            fieldKey={key}
            label={`${meta.label}${labelSuffix}`}
            placeholder={meta.placeholder}
            minCh={meta.minCh}
          />,
        );
      } else {
        parts.push(match[0]);
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }
    return parts;
  }

  return (
    <article
      className={`prepared-form mx-auto w-full max-w-[820px] rounded-md border border-[#d6d0c4] bg-[#fffdf9] p-6 pb-16 font-serif text-[#1c1917] shadow-lg sm:p-11 sm:pb-20 print:pb-0 ${className}`}
    >
      {pageBadge && (
        <div className="mb-3 flex justify-end print:hidden">
          <span className="rounded-full border border-stone-300 bg-stone-100 px-2.5 py-0.5 font-sans text-[10.5px] font-semibold text-stone-700">
            {pageBadge}
          </span>
        </div>
      )}

      {notice && (
        <div
          role="note"
          className="mb-5 rounded-lg border border-amber-500/60 bg-amber-50/90 px-3.5 py-2.5 font-sans text-xs leading-relaxed text-amber-950"
        >
          {notice}
        </div>
      )}

      {template ? (
        <div className="space-y-2.5 text-[13px] leading-relaxed text-[#1c1917]">
          {template.split("\n").map((rawLine, idx) => {
            const trimmed = rawLine.trim();
            if (!trimmed) return null;

            if (isCenteredLegalHeading(trimmed)) {
              const isMainTitle = trimmed === "ИЗЈАВА" || trimmed === "ДОГОВОР ЗА ОСНОВАЊЕ";
              return (
                <p
                  key={idx}
                  className={`pt-2 text-center font-bold text-[#18181b] ${
                    isMainTitle ? "text-base tracking-wider" : "text-[13px]"
                  }`}
                >
                  {renderLineWithTokens(trimmed, idx)}
                </p>
              );
            }

            return (
              <p key={idx} className="text-justify">
                {renderLineWithTokens(trimmed, idx)}
              </p>
            );
          })}
        </div>
      ) : (
        placeholderDoc && (
          <div className="space-y-5 text-[13px] leading-relaxed text-[#1c1917]">
            <div className="text-center">
              <h3 className="text-base font-bold uppercase tracking-wider text-[#18181b]">
                {placeholderDoc.heading}
              </h3>
              <p className="mt-1 text-xs text-[#57534e]">{placeholderDoc.subtitle}</p>
            </div>

            <div className="space-y-3">
              <div>
                <p className="font-bold">1. Податоци за основачот / трговецот-поединец</p>
                <p>
                  Име и презиме:{" "}
                  <ClickableDocField
                    {...shared}
                    inline
                    fieldKey="fullName"
                    label="Име и презиме на основач"
                    placeholder="Име и презиме"
                  />
                  , ЕМБГ:{" "}
                  <ClickableDocField
                    {...shared}
                    inline
                    fieldKey="embg"
                    label="ЕМБГ на основач"
                    placeholder="13 цифри"
                    minCh={14}
                  />
                  , лична карта бр.:{" "}
                  <ClickableDocField
                    {...shared}
                    inline
                    fieldKey="idCardNumber"
                    label="Број на лична карта на основач"
                    placeholder="Бр. лична карта"
                  />
                  , адреса:{" "}
                  <ClickableDocField
                    {...shared}
                    inline
                    fieldKey="address"
                    label="Адреса на живеење на основач"
                    placeholder="Адреса на живеење"
                    minCh={20}
                  />
                  .
                </p>
              </div>

              <div>
                <p className="font-bold">2. Фирма и седиште ({placeholderDoc.entityLabel})</p>
                <p>
                  Назив:{" "}
                  <ClickableDocField
                    {...shared}
                    inline
                    fieldKey="companyName"
                    label="Назив на фирмата"
                    placeholder="Назив на фирма"
                  />{" "}
                  <strong>{placeholderDoc.entityLabel}</strong>, место:{" "}
                  <ClickableDocField
                    {...shared}
                    inline
                    fieldKey="companyCity"
                    label="Место (град)"
                    placeholder="Град"
                    minCh={8}
                  />
                  .
                </p>
              </div>

              <div>
                <p className="font-bold">3. Изјава согласно член 29 од Законот за трговските друштва</p>
                <div className="mt-1.5 rounded-lg border border-dashed border-stone-400 bg-stone-50/80 p-3.5 font-sans text-xs text-stone-700">
                  {placeholderDoc.placeholderNote}
                </div>
              </div>
            </div>

            <footer className="mt-8 flex flex-wrap items-end justify-between gap-6 pt-4">
              <div>
                <ClickableDocField
                  {...shared}
                  inline
                  fieldKey="companyCity"
                  label="Место на изјавата"
                  placeholder="Град"
                  minCh={8}
                />
                ,{" "}
                <ClickableDocField
                  {...shared}
                  inline
                  fieldKey="docDate"
                  label="Датум на актот"
                  placeholder="дд.мм.гггг"
                  minCh={11}
                />
              </div>
              <div className="text-right">
                <p>Трговец-поединец</p>
                <p className="mt-2">_________________</p>
                <ClickableDocField
                  {...shared}
                  inline
                  fieldKey="fullName"
                  label="Потпис на трговец-поединец"
                  placeholder="Име и презиме"
                />
              </div>
            </footer>
          </div>
        )
      )}
    </article>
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
  const shared: SharedFormInputProps = { values, previewValues, recentlyFilledKeys, onChange: onFieldChange };
  const checkProps = { checkedMap: checkboxValues, onToggle: onCheckboxChange };

  /* -----------------------------------------------------------------------
   * 1. ЦРРСМ ОБРАЗЕЦ ПО (Founding Application — fits one A4 page)
   * --------------------------------------------------------------------- */
  if (doc.id === "obrazec-po") {
    return (
      <article className="prepared-form obrazec-po-sheet mx-auto w-full max-w-[820px] rounded-md border border-[#d6d0c4] bg-[#fffdf9] p-4 pb-14 text-[#1c1917] shadow-lg sm:p-7 sm:pb-16 print:pb-0">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#991b1b] pb-2">
          <div className="flex items-center gap-3">
            <div className="grid h-8 w-8 shrink-0 rotate-45 place-items-center rounded-[3px] bg-[#991b1b] text-white shadow-xs">
              <span className="-rotate-45 text-[10.5px] font-extrabold tracking-tighter">ЦР</span>
            </div>
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#18181b] sm:text-[12.5px]">
                ЦЕНТРАЛЕН РЕГИСТАР НА РЕПУБЛИКА СЕВЕРНА МАКЕДОНИЈА
              </p>
              <p className="text-[10.5px] text-[#57534e]">
                www.crm.com.mk · Едношалтерски систем за е-Регистрација
              </p>
            </div>
          </div>
          <div className="rounded-md border-2 border-[#991b1b] bg-[#991b1b]/5 px-2.5 py-0.5 text-sm font-extrabold tracking-tight text-[#991b1b]">
            Образец ПО
          </div>
        </header>

        <h3 className="my-2.5 text-center text-xs font-extrabold uppercase leading-snug tracking-wide text-[#18181b] sm:text-[13px]">
          {doc.officialTitle}
        </h3>

        {/* Section 1: Подносител */}
        <section className="mb-2 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-2.5">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#e7e5e4] pb-1">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#991b1b]">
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

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Презиме</span>
              <ClickableDocField {...shared} fieldKey="lastName" label="Презиме на подносител" />
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Име</span>
              <ClickableDocField {...shared} fieldKey="firstName" label="Име на подносител" />
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-[#44403c]">ЕМБГ:</span>
              <ClickableEmbgBoxes {...shared} fieldKey="embg" label="ЕМБГ на подносител" />
            </div>
            <div className="min-w-[170px] flex-1">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Контакт телефон</span>
              <ClickableDocField {...shared} fieldKey="phone" label="Контакт телефон" />
            </div>
          </div>

          <div className="mt-2 grid gap-2 sm:grid-cols-4">
            <div className="min-w-0 sm:col-span-2">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Улица</span>
              <ClickableDocField {...shared} fieldKey="street" label="Улица на подносител" />
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Број</span>
              <ClickableDocField {...shared} fieldKey="houseNumber" label="Куќен број" />
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Место / Општина</span>
              <div className="grid min-w-0 grid-cols-[1fr_auto_1fr] items-center gap-1">
                <ClickableDocField {...shared} fieldKey="city" label="Место" />
                <span className="text-[#a8a29e]">/</span>
                <ClickableDocField {...shared} fieldKey="municipality" label="Општина" />
              </div>
            </div>
          </div>
        </section>

        {/* Section 2.1: Вид на субјект (includes ПДОО checkbox) */}
        <section className="mb-2 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-2.5">
          <span className="mb-1.5 block text-[10.5px] font-extrabold uppercase tracking-wider text-[#991b1b]">
            2.1 Вид на субјект на упис во трговскиот регистар
          </span>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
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
            <OfficialCheck
              {...checkProps}
              checkKey="po-type-pdoo"
              defaultChecked={entityType === "pdoo"}
              label="ПДОО"
            />
            <OfficialCheck {...checkProps} checkKey="po-type-ad" label="Акционерско друштво" />
            <OfficialCheck {...checkProps} checkKey="po-type-jtd" label="Јавно трговско друштво" />
            <OfficialCheck {...checkProps} checkKey="po-type-kd" label="Командитно друштво" />
            <OfficialCheck {...checkProps} checkKey="po-type-branch" label="Подружница" />
            <OfficialCheck {...checkProps} checkKey="po-type-other" label="Друго правно лице" />
          </div>
        </section>

        {/* Section 3–7 */}
        <section className="mb-2 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-2.5">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#e7e5e4] pb-1">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#991b1b]">
              3–7. Фирма (назив), седиште и основна главнина
            </span>
            <span className="text-[10px] text-[#57534e]">
              Правна форма: <strong>{entityLabel}</strong>
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="min-w-0 sm:col-span-2">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">
                3. Назив на фирмата ({entityLabel})
              </span>
              <ClickableDocField {...shared} fieldKey="companyName" label="Назив на фирмата" />
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">
                4. Скратен назив (+ {entityLabel})
              </span>
              <ClickableDocField {...shared} fieldKey="shortName" label="Скратен назив" />
            </div>
          </div>

          <div className="mt-2 grid gap-2 sm:grid-cols-4">
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">6. Општина</span>
              <ClickableDocField {...shared} fieldKey="companyMunicipality" label="Општина на седиште" />
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Место</span>
              <ClickableDocField {...shared} fieldKey="companyCity" label="Град на седиште" />
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Улица</span>
              <ClickableDocField {...shared} fieldKey="companyStreet" label="Улица на седиште" />
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Број</span>
              <ClickableDocField {...shared} fieldKey="companyHouseNumber" label="Број на седиште" />
            </div>
          </div>

          <div className="mt-2 grid gap-2.5 border-t border-[#e7e5e4] pt-1.5 sm:grid-cols-3">
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">
                5.1 Акт за основање
              </span>
              <p className="pt-0.5 text-xs font-semibold text-[#292524]">
                {entityType === "tp"
                  ? "Изјава по чл. 29 од ЗТД (ТП)"
                  : entityType === "doo"
                    ? "Договор за основање ДОО"
                    : entityType === "pdoo"
                      ? "Изјава за основање ПДОО"
                      : "Изјава за основање ДООЕЛ"}
              </p>
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">
                7. Основна главнина
              </span>
              {entityType === "tp" ? (
                <p className="pt-0.5 text-xs text-[#57534e]">Не се впишува за ТП</p>
              ) : (
                <ClickableDocField {...shared} fieldKey="foundingCapital" label="Основна главнина" />
              )}
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Валута</span>
              {entityType === "tp" ? (
                <p className="pt-0.5 text-xs text-[#57534e]">—</p>
              ) : (
                <ClickableDocField {...shared} fieldKey="capitalCurrency" label="Валута на влог" />
              )}
            </div>
          </div>
        </section>

        {/* Section 8 & 9 */}
        <section className="mb-2 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-2.5">
          <span className="mb-1.5 block text-[10.5px] font-extrabold uppercase tracking-wider text-[#991b1b]">
            8. Основач(и) и 9.1 Орган на управување / Управител
          </span>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">
                Управител (име и презиме)
              </span>
              <ClickableDocField {...shared} fieldKey="managerName" label="Име и презиме на управител (ПО)" />
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Занимање</span>
              <ClickableDocField {...shared} fieldKey="managerOccupation" label="Занимање на управител" />
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">Овластување</span>
              <div className="pt-0.5">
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
            <div className="mt-2 grid gap-2.5 rounded-lg border border-amber-800/25 bg-amber-50/50 p-2 sm:grid-cols-3">
              <div className="min-w-0 sm:col-span-2">
                <span className="block text-[9.5px] font-bold uppercase text-[#991b1b]">
                  8.2 Втор содружник (ДОО)
                </span>
                <ClickableDocField {...shared} fieldKey="coFounderName" label="Податоци за втор содружник" />
              </div>
              <div className="min-w-0">
                <span className="block text-[9.5px] font-bold uppercase text-[#991b1b]">ЕМБГ на содружник</span>
                <ClickableDocField {...shared} fieldKey="coFounderEmbg" label="ЕМБГ на втор содружник" />
              </div>
            </div>
          )}
        </section>

        {/* Section 10, 15, 16, 17 */}
        <section className="mb-2 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-2.5">
          <span className="mb-1.5 block text-[10.5px] font-extrabold uppercase tracking-wider text-[#991b1b]">
            10 / 15. Претежна дејност (НКД), 16. Банка и 17. Контакт
          </span>
          <div className="mb-1.5 flex flex-wrap gap-4">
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
          <div className="grid gap-2.5 sm:grid-cols-4">
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">15. НКД Шифра</span>
              <ClickableDocField {...shared} fieldKey="nkdCode" label="НКД шифра на дејност" />
            </div>
            <div className="min-w-0 sm:col-span-3">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">
                Назив на претежна дејност
              </span>
              <ClickableDocField {...shared} fieldKey="activity" label="Опис на претежна дејност" />
            </div>
          </div>

          <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">
                16. Избор на банка за прва сметка
              </span>
              <ClickableDocField {...shared} fieldKey="bankName" label="Избрана деловна банка" />
            </div>
            <div className="min-w-0">
              <span className="block text-[9.5px] font-medium uppercase text-[#57534e]">
                17. Е-пошта за достава на решение
              </span>
              <ClickableDocField {...shared} fieldKey="email" label="Електронска пошта" />
            </div>
          </div>
        </section>

        {/* Attachments */}
        <section className="rounded-xl border border-[#78716c] bg-[#fafaf9] p-2.5 text-[11px]">
          <p className="mb-1 font-bold uppercase text-[#44403c]">Кон пријавата за упис приложувам:</p>
          <div className="grid gap-1 sm:grid-cols-2">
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
              label="Изјава од управител и документ за идентификација"
            />
          </div>
        </section>

        <footer className="mt-3 flex flex-wrap items-end justify-between gap-4 border-t border-[#d6d3d1] pt-2 text-xs text-[#292524]">
          <div>
            <span>Датум: </span>
            <strong>{values.docDate || dateStr} год.</strong>
          </div>
          <div className="text-right">
            <span className="block text-[10px] text-[#57534e]">Потпис на подносител:</span>
            <span className="mt-1 inline-block min-w-[200px] border-b border-[#292524] pb-0.5 text-center font-semibold">
              {values.fullName?.trim() ||
                (values.firstName || values.lastName
                  ? `${values.firstName ?? ""} ${values.lastName ?? ""}`.trim()
                  : " ")}
            </span>
          </div>
        </footer>
      </article>
    );
  }

  /* -----------------------------------------------------------------------
   * 2. TEXT DOCUMENTS (Изјава за основање, Договор за основање, Изјави чл. 29/32/183)
   *    Shared component rendering exact official wording or structured placeholder.
   * --------------------------------------------------------------------- */
  if (doc.id === "izjava-osnovanje") {
    const pdooNotice =
      entityType === "pdoo"
        ? "Забелешка за ПДОО: Официјалниот текст за ПДОО не е доставен — прикажан е текстот на Изјава за основање (за 1 основач) како привремен образец. Доколку ПДОО го основаат 2 или 3 физички лица, потребен е Договор за основање."
        : undefined;
    return (
      <LegalTextDocumentPaper
        template={foundingStatementTemplate(entityType)}
        shared={shared}
        notice={pdooNotice}
      />
    );
  }

  if (doc.id === "dogovor-osnovanje") {
    return <LegalTextDocumentPaper template={TEXT_D_DOGOVOR_OSNOVANJE_DOO} shared={shared} />;
  }

  if (doc.id === "izjava-osnovac-29-32") {
    if (entityType === "doo") {
      return (
        <>
          <LegalTextDocumentPaper
            template={TEXT_B_IZJAVA_OSNOVAC_29_32}
            shared={shared}
            useSecondaryPerson={false}
            pageBadge="Основач 1 од 2"
          />
          <LegalTextDocumentPaper
            template={TEXT_B_IZJAVA_OSNOVAC_29_32}
            shared={shared}
            useSecondaryPerson={true}
            pageBadge="Основач 2 од 2"
            className="mt-6 print:mt-0"
          />
        </>
      );
    }
    return <LegalTextDocumentPaper template={TEXT_B_IZJAVA_OSNOVAC_29_32} shared={shared} />;
  }

  if (doc.id === "izjava-upravitel-32-183") {
    if (entityType === "doo") {
      return (
        <>
          <LegalTextDocumentPaper
            template={TEXT_C_IZJAVA_UPRAVITEL_32_183}
            shared={shared}
            useSecondaryPerson={false}
            pageBadge="Управител 1 од 2"
          />
          <LegalTextDocumentPaper
            template={TEXT_C_IZJAVA_UPRAVITEL_32_183}
            shared={shared}
            useSecondaryPerson={true}
            pageBadge="Управител 2 од 2"
            className="mt-6 print:mt-0"
          />
        </>
      );
    }
    return <LegalTextDocumentPaper template={TEXT_C_IZJAVA_UPRAVITEL_32_183} shared={shared} />;
  }

  if (doc.id === "izjava-tp-29") {
    return (
      <LegalTextDocumentPaper
        shared={shared}
        notice="Официјалниот текст за Изјава по член 29 од ЗТД за Трговец-поединец (ТП) не е доставен."
        placeholderDoc={{
          heading: "ИЗЈАВА ПО ЧЛЕН 29 ОД ЗАКОНОТ ЗА ТРГОВСКИТЕ ДРУШТВА",
          subtitle: "За упис на Трговец-поединец (ТП) во Трговскиот регистар",
          placeholderNote:
            "Привремен образец: официјалниот текст на Изјавата по член 29 од ЗТД за ТП не е доставен. Овде се наведува изјавата под полна морална, материјална и кривична одговорност дека не постојат законски пречки по член 29 од Законот за трговските друштва.",
          entityLabel,
        }}
      />
    );
  }

  /* -----------------------------------------------------------------------
   * 3. УЈП ДДВ-01 (VAT Registration — Signature Teal #2B8A82 Grid)
   * --------------------------------------------------------------------- */
  if (doc.id === "ddv-01") {
    return (
      <article className="prepared-form mx-auto w-full max-w-[820px] rounded-md border border-[#d6d0c4] bg-[#fffdf9] p-5 pb-16 text-[#1c1917] shadow-lg sm:p-9 sm:pb-20 print:pb-0">
        <header className="mb-4 flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-[#2B8A82] pb-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2B8A82]">
              Република Северна Македонија · Управа за јавни приходи
            </p>
            <h3 className="mt-1 text-base font-extrabold uppercase text-[#18181b]">{doc.officialTitle}</h3>
            <p className="mt-0.5 text-[11px] text-[#57534e]">
              Закон за данокот на додадена вредност · Законски праг: 2.000.000 денари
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
            Датум: <strong>{values.docDate || dateStr}</strong>
          </div>
          <div>Потпис на овластено лице: ________________________</div>
        </footer>
      </article>
    );
  }

  /* -----------------------------------------------------------------------
   * 4. АХВ ОБ 8.5-4.2-46в03 (Food Operator & Facility Registration)
   * --------------------------------------------------------------------- */
  if (doc.id === "ahv-hrana") {
    const ahvRow = (num: string, title: string, content: ReactNode) => (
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
      <article className="prepared-form mx-auto w-full max-w-[820px] rounded-md border border-[#d6d0c4] bg-[#fffdf9] p-5 pb-16 text-[#1c1917] shadow-lg sm:p-9 sm:pb-20 print:pb-0">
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
            <div className="space-y-1.5">
              <div className="grid gap-2 sm:grid-cols-2">
                <ClickableDocField {...shared} fieldKey="fullName" label="Одговорно лице во објектот (АХВ)" />
                <ClickableDocField {...shared} fieldKey="address" label="Адреса на одговорно лице (АХВ)" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold text-[#57534e]">ЕМБГ:</span>
                <ClickableEmbgBoxes {...shared} fieldKey="embg" label="ЕМБГ на одговорно лице (АХВ)" />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <ClickableDocField {...shared} fieldKey="phone" label="Контакт телефон за инспекциски надзор" />
                <ClickableDocField {...shared} fieldKey="email" label="Е-пошта на оператор со храна" />
              </div>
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

        <p className="mt-4 text-justify text-xs leading-relaxed text-[#1c1917]">
          Изјавувам дека објектот од точка 7 на ова барање ги исполнува условите за вршење на активноста/дејноста наведена во точка 6 на ова барање, утврдени со прописите од областа на безбедност на храна.
        </p>

        <footer className="mt-5 flex flex-wrap items-end justify-between gap-6 text-xs">
          <div>
            Датум и место: <strong>{values.docDate || dateStr}</strong>
          </div>
          <div>М.П. &nbsp;&nbsp;&nbsp; Овластено лице: ________________________</div>
        </footer>
      </article>
    );
  }

  return null;
}
