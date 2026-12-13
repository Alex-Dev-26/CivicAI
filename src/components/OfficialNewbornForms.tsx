import { useRef, type ReactNode } from "react";
import { Check } from "lucide-react";
import {
  getNewbornExclusiveGroup,
  type NewbornCompilationConfig,
  type NewbornDocumentSpec,
  type NewbornDocumentTheme,
  type NewbornFieldKey,
  type NewbornValues,
} from "@/lib/newborn-documents";
import { describeDaysLeft, toLocalDateString, type DatedPlanDeadline } from "@/lib/newborn-plan";

export const NEWBORN_THEME_COLORS: Record<NewbornDocumentTheme, string> = {
  "uvmk-navy": "#1e3a5f",
  "fzo-blue": "#1d4ed8",
  "fzo-sky": "#0369a1",
  "csr-plum": "#7e22ce",
  "fzo-indigo": "#3730a3",
  "mvr-slate": "#334155",
};

type SharedFieldProps = {
  values: NewbornValues;
  previewValues: NewbornValues;
  recentlyFilledKeys: ReadonlySet<NewbornFieldKey>;
  onChange: (key: NewbornFieldKey, value: string) => void;
};

/**
 * Caret-only borderless input (same UX as the business studio):
 * no borders or focus rings, "..." truncation, gray italic AI suggestion that
 * is accepted on focus.
 */
function NewbornDocField({
  fieldKey,
  label,
  values,
  previewValues,
  recentlyFilledKeys,
  onChange,
  placeholder = "",
}: SharedFieldProps & { fieldKey: NewbornFieldKey; label: string; placeholder?: string | undefined }) {
  const rawValue = values[fieldKey] ?? "";
  const committed = rawValue.trim();
  const ghostValue = !committed ? (previewValues[fieldKey] ?? "").trim() : "";
  const state = committed ? "filled" : ghostValue ? "ghost" : "empty";
  return (
    <div
      className={`min-w-0 w-full border-b border-[#78716c]/50 py-0.5 transition-colors duration-300 ${
        recentlyFilledKeys.has(fieldKey) ? "bg-emerald-100/70" : ""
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
        onFocus={() => {
          if (!committed && ghostValue) onChange(fieldKey, ghostValue);
        }}
        onChange={(e) => onChange(fieldKey, e.target.value)}
        className="block min-w-0 w-full truncate text-ellipsis whitespace-nowrap border-0 bg-transparent p-0 text-[12.5px] font-semibold text-[#18181b] caret-[#18181b] shadow-none outline-none ring-0 placeholder:font-normal placeholder:italic placeholder:text-[#78716c]/75 focus:border-0 focus:bg-transparent focus:shadow-none focus:outline-none focus:ring-0"
      />
    </div>
  );
}

/** 13 single-digit inputs: auto-advance, paste, arrow keys and backspace. */
function NewbornEmbgBoxes({
  fieldKey,
  label,
  values,
  previewValues,
  onChange,
}: SharedFieldProps & { fieldKey: NewbornFieldKey; label: string }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const committed = (values[fieldKey] ?? "").replace(/[^\d ]/g, "").slice(0, 13);
  const ghost = !committed ? (previewValues[fieldKey] ?? "").replace(/\D/g, "").slice(0, 13) : "";
  // Latest value, updated synchronously: auto-advance focus happens before React re-renders,
  // so onFocus must not see a stale empty value and overwrite typed/pasted digits with the suggestion.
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
    <div role="group" aria-label={label} className="inline-flex overflow-hidden rounded-[4px] border border-stone-800 bg-white">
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
            if (!latestRef.current.trim() && ghost) emit(ghost);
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

/** Dark-fill square checkbox; text stays selectable for "Ask CivicAI". */
function NewbornCheck({
  checkKey,
  checkedMap,
  onToggle,
  label,
}: {
  checkKey: string;
  checkedMap: Record<string, boolean>;
  onToggle: (key: string, next: boolean) => void;
  label: string;
}) {
  const checked = checkedMap[checkKey] ?? false;
  const exclusive = Boolean(getNewbornExclusiveGroup(checkKey));
  return (
    <button
      type="button"
      role={exclusive ? "radio" : "checkbox"}
      aria-checked={checked}
      onClick={() => onToggle(checkKey, exclusive ? true : !checked)}
      className="group inline-flex cursor-pointer items-start gap-1.5 text-left text-[11.5px] font-medium text-[#292524]"
    >
      <span
        className={`mt-px grid h-4 w-4 shrink-0 place-items-center rounded-[3px] border-[1.5px] transition-colors ${
          checked ? "border-[#18181b] bg-[#18181b] text-white" : "border-[#292524] bg-white text-transparent group-hover:bg-stone-100"
        }`}
      >
        <Check className="h-3 w-3 stroke-[3.2]" />
      </span>
      <span className="leading-tight">{label}</span>
    </button>
  );
}

function Section({ title, color, children, aside }: { title: string; color: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="mb-3 rounded-xl border-[1.5px] border-[#292524] bg-white/70 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#e7e5e4] pb-1.5">
        <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color }}>
          {title}
        </span>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Cell({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <span className="block text-[10px] font-medium uppercase text-[#57534e]">{label}</span>
      {children}
    </div>
  );
}

export function OfficialNewbornFormPaper({
  doc,
  config,
  values,
  previewValues,
  checkboxValues = {},
  recentlyFilledKeys,
  onFieldChange,
  onCheckboxChange = () => {},
  dateStr,
  personalDeadline = null,
}: {
  doc: NewbornDocumentSpec;
  config: NewbornCompilationConfig;
  values: NewbornValues;
  previewValues: NewbornValues;
  checkboxValues?: Record<string, boolean> | undefined;
  recentlyFilledKeys: ReadonlySet<NewbornFieldKey>;
  onFieldChange: (key: NewbornFieldKey, value: string) => void;
  onCheckboxChange?: ((key: string, next: boolean) => void) | undefined;
  dateStr: string;
  personalDeadline?: DatedPlanDeadline | null | undefined;
}) {
  const color = NEWBORN_THEME_COLORS[doc.theme];
  const shared: SharedFieldProps = { values, previewValues, recentlyFilledKeys, onChange: onFieldChange };
  const checks = { checkedMap: checkboxValues, onToggle: onCheckboxChange };
  const field = (key: NewbornFieldKey, label: string, placeholder?: string) => (
    <NewbornDocField {...shared} fieldKey={key} label={label} placeholder={placeholder} />
  );

  const parentSection = (title: string, extra?: ReactNode) => (
    <Section title={title} color={color}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Cell label="Презиме">{field("lastName", "Презиме на родител")}</Cell>
        <Cell label="Име">{field("firstName", "Име на родител")}</Cell>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[10.5px] font-bold uppercase text-[#44403c]">ЕМБГ:</span>
          <NewbornEmbgBoxes {...shared} fieldKey="embg" label="ЕМБГ на родител" />
        </div>
        <Cell label="Телефон" className="min-w-[180px] flex-1">
          {field("phone", "Телефон на родител")}
        </Cell>
      </div>
      <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
        <Cell label="Адреса на живеење" className="sm:col-span-2">
          {field("address", "Адреса на живеење")}
        </Cell>
        <Cell label="Општина">{field("municipality", "Општина")}</Cell>
      </div>
      {extra}
    </Section>
  );

  const childSection = (title: string, opts: { embg?: boolean; place?: boolean; extra?: ReactNode } = {}) => (
    <Section
      title={title}
      color={color}
      aside={<span className="text-[10px] text-[#57534e]">Податоците за детето не се зачувуваат</span>}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Cell label="Име и презиме на детето" className="sm:col-span-2">
          {field("childName", "Име и презиме на детето")}
        </Cell>
        <Cell label="Датум на раѓање">{field("childBirthDate", "Датум на раѓање на детето", "дд.мм.гггг")}</Cell>
      </div>
      {(opts.place || opts.embg) && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
          {opts.embg && (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[10.5px] font-bold uppercase text-[#44403c]">ЕМБГ на детето:</span>
              <NewbornEmbgBoxes {...shared} fieldKey="childEmbg" label="ЕМБГ на детето" />
            </div>
          )}
          {opts.place && (
            <Cell label="Место на раѓање" className="min-w-[180px] flex-1">
              {field("childBirthPlace", "Место на раѓање на детето")}
            </Cell>
          )}
        </div>
      )}
      {opts.extra}
    </Section>
  );

  const attachments = (items: { key: string; label: string }[]) => (
    <section className="mb-3 rounded-xl border border-[#d6d3d1] bg-[#f5f5f4]/70 p-3">
      <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-[#44403c]">
        Кон барањето приложувам:
      </span>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <NewbornCheck key={item.key} {...checks} checkKey={item.key} label={item.label} />
        ))}
      </div>
    </section>
  );

  let body: ReactNode = null;

  if (doc.id === "uvmk-upis") {
    const marital = config.union === "marital";
    body = (
      <>
        {parentSection("1. Подносител на пријавата (родител)")}
        {childSection("2. Податоци за новороденото дете", {
          place: true,
          extra: (
            <div className="mt-2.5 flex flex-wrap gap-4">
              <NewbornCheck {...checks} checkKey="uvmk-place-hospital" label="Родено во здравствена установа" />
              <NewbornCheck {...checks} checkKey="uvmk-place-home" label="Родено во домашни услови" />
            </div>
          ),
        })}
        <Section title="3. Другиот родител и заедница" color={color}>
          <Cell label="Име и презиме на другиот родител">{field("otherParent", "Име и презиме на другиот родител")}</Cell>
          <div className="mt-2.5 flex flex-wrap gap-4">
            <NewbornCheck {...checks} checkKey="uvmk-union-marital" label="Брачна заедница" />
            <NewbornCheck {...checks} checkKey="uvmk-union-extramarital" label="Вонбрачна заедница" />
          </div>
        </Section>
        {attachments([
          { key: "uvmk-att-id", label: "Документи за идентификација на родителите" },
          ...(marital
            ? [{ key: "uvmk-att-marriage", label: "Извод од матична книга на венчани" }]
            : [
                { key: "uvmk-att-parents-birth", label: "Изводи од матична книга на родени за родителите" },
                { key: "uvmk-att-paternity", label: "Изјава за признавање татковство" },
              ]),
          { key: "uvmk-att-foreign", label: "Изјава за согласност (ако родител е странски државјанин)" },
          { key: "uvmk-att-home-birth", label: "Лекарска потврда (раѓање во домашни услови)" },
        ])}
      </>
    );
  } else if (doc.id === "fzo-zo1") {
    body = (
      <>
        {parentSection(
          "1. Осигуреник — носител на осигурувањето",
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            <Cell label="ЕЗБО (единствен здравствен број)">{field("insuranceNumber", "ЕЗБО на осигурениот родител")}</Cell>
            <div className="flex flex-wrap items-end gap-4 pb-0.5">
              <NewbornCheck {...checks} checkKey="zo1-parent-mother" label="Мајка" />
              <NewbornCheck {...checks} checkKey="zo1-parent-father" label="Татко" />
            </div>
          </div>,
        )}
        {childSection("2. Член на семејство што се пријавува (дете)", { embg: true })}
        {attachments([{ key: "zo1-att-birth", label: "Извод од матична книга на родени за детето" }])}
      </>
    );
  } else if (doc.id === "fzo-pediatar") {
    body = (
      <>
        {childSection("1. Осигурено лице (дете до 14 години)", { embg: true })}
        <Section title="2. Родител што го врши изборот" color={color}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Cell label="Презиме">{field("lastName", "Презиме на родител")}</Cell>
            <Cell label="Име">{field("firstName", "Име на родител")}</Cell>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[10.5px] font-bold uppercase text-[#44403c]">ЕМБГ:</span>
              <NewbornEmbgBoxes {...shared} fieldKey="embg" label="ЕМБГ на родител" />
            </div>
            <div className="flex flex-wrap gap-4">
              <NewbornCheck {...checks} checkKey="ped-parent-mother" label="Мајка" />
              <NewbornCheck {...checks} checkKey="ped-parent-father" label="Татко" />
            </div>
          </div>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            <Cell label="ЕЗБО на родителот">{field("insuranceNumber", "ЕЗБО на осигурениот родител")}</Cell>
            <Cell label="Телефон">{field("phone", "Телефон на родител")}</Cell>
          </div>
        </Section>
        <Section title="3. Избран матичен лекар — педијатар" color={color}>
          <p className="text-[11.5px] leading-relaxed text-[#44403c]">
            Изборот се потврдува со електронска изјава преку веб-порталот на ФЗО, испечатена и потпишана од
            родителот и од избраниот педијатар. Листата на педијатри е на fzo.org.mk.
          </p>
        </Section>
        {attachments([
          { key: "ped-att-portal", label: "Електронска изјава од порталот на ФЗО (потпишана)" },
          { key: "ped-att-booklet", label: "Мајчина книшка и документација од породилиштето" },
        ])}
      </>
    );
  } else if (doc.id === "csr-pomosh") {
    body = (
      <>
        {parentSection(
          "1. Барател (родител)",
          <div className="mt-2.5">
            <Cell label="Трансакциска сметка за исплата">{field("bankAccount", "Трансакциска сметка на родителот")}</Cell>
          </div>,
        )}
        {childSection("2. Новороденче", {
          place: true,
          extra: (
            <div className="mt-2.5 flex flex-wrap items-center gap-4">
              <span className="text-[10px] font-medium uppercase text-[#57534e]">Живородено дете по ред:</span>
              <NewbornCheck {...checks} checkKey="csr-order-first" label="Прво" />
              <NewbornCheck {...checks} checkKey="csr-order-second" label="Второ" />
            </div>
          ),
        })}
        {attachments([
          { key: "csr-att-id", label: "Лична карта (ја доставува барателот)" },
          { key: "csr-att-booklet", label: "Мајчина книшка (ја доставува барателот)" },
        ])}
        <p className="mb-3 text-[11px] leading-relaxed text-[#57534e]">
          Изводот од матична книга на родени Центарот го прибавува по службена должност.
        </p>
      </>
    );
  } else if (doc.id === "fzo-porodilno") {
    body = (
      <>
        {parentSection(
          "1. Осигуреник (вработен родител)",
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            <Cell label="ЕЗБО (единствен здравствен број)">{field("insuranceNumber", "ЕЗБО на осигурениот родител")}</Cell>
            <Cell label="Трансакциска сметка">{field("bankAccount", "Трансакциска сметка на родителот")}</Cell>
          </div>,
        )}
        {childSection("2. Податоци за детето")}
        {attachments([
          { key: "n2-att-isr", label: "Извештај за привремена спреченост за работа (ИСР) од избран лекар" },
          { key: "n2-att-birth", label: "Извод од матична книга на родени за детето (копие)" },
          { key: "n2-att-adoption", label: "Решение за посвојување од ЦСР (само за посвоено дете)" },
          { key: "n2-att-single-employee", label: "Изјава заверена на нотар (правно лице со еден вработен)" },
        ])}
      </>
    );
  } else if (doc.id === "mvr-pasosh") {
    body = (
      <>
        {childSection("1. Лице за кое се бара патна исправа (дете до 4 години)", { embg: true, place: true })}
        {parentSection("2. Родител — законски застапник")}
        <Section title="3. Постапка" color={color}>
          <div className="flex flex-wrap gap-4">
            <NewbornCheck {...checks} checkKey="pas-procedure-regular" label="Редовна постапка (1.600 ден.)" />
            <NewbornCheck {...checks} checkKey="pas-procedure-urgent" label="Итна постапка (6.200 ден.)" />
          </div>
        </Section>
        {attachments([
          { key: "pas-att-birth", label: "Извод од матична книга на родени (фотокопија е прифатлива)" },
          { key: "pas-att-presence", label: "Лично присуство на детето" },
        ])}
      </>
    );
  }

  return (
    <article className="prepared-form mx-auto w-full max-w-[820px] rounded-md border border-[#d6d0c4] bg-[#fffdf9] p-5 pb-16 text-[#1c1917] shadow-lg sm:p-9 sm:pb-20 print:pb-0">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b-[2.5px] pb-3" style={{ borderColor: color }}>
        <div className="flex items-center gap-3.5">
          <div
            className="grid h-9 min-w-9 shrink-0 place-items-center rounded-md px-1.5 text-[10.5px] font-extrabold tracking-tight text-white shadow-xs"
            style={{ backgroundColor: color }}
          >
            {doc.institutionShort}
          </div>
          <div>
            <p className="text-xs font-extrabold tracking-wide text-[#18181b] sm:text-[13px]">
              {doc.institution.split(" — ")[1]?.toUpperCase() ?? doc.institution.toUpperCase()}
            </p>
            <p className="text-[11px] text-[#57534e]">Република Северна Македонија · {doc.legalBasis}</p>
          </div>
        </div>
        <div
          className="rounded-md border-2 px-3 py-1 text-sm font-extrabold tracking-tight"
          style={{ borderColor: color, color }}
        >
          {doc.codeBadge}
        </div>
      </header>

      <p className="mt-3 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-[#78716c]">
        Подготвителен лист
      </p>
      <h3 className="mb-3.5 mt-1 text-center text-xs font-extrabold uppercase leading-snug tracking-wide text-[#18181b] sm:text-[13.5px]">
        {doc.officialTitle}
      </h3>

      {body}

      <section className="mb-3 grid gap-2 rounded-xl border border-dashed p-3 text-[11px] leading-relaxed sm:grid-cols-2" style={{ borderColor: color }}>
        <p>
          <strong>Рок:</strong> {doc.deadline}
        </p>
        <p>
          <strong>Такса:</strong> {doc.fee}
        </p>
        {personalDeadline && (
          <p
            role="status"
            className={`rounded-lg px-2.5 py-1.5 font-semibold sm:col-span-2 print:hidden ${
              personalDeadline.status === "overdue"
                ? "bg-red-100 text-red-800"
                : personalDeadline.status === "soon"
                  ? "bg-amber-100 text-amber-900"
                  : "bg-emerald-100 text-emerald-900"
            }`}
          >
            Ваш рок: до {toLocalDateString(personalDeadline.date)} ({describeDaysLeft(personalDeadline.daysLeft)})
            {personalDeadline.status === "overdue" ? ` · ${personalDeadline.overdueNote}` : ""}
          </p>
        )}
      </section>

      <footer className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-[#e7e5e4] pt-3 text-xs">
        <div>
          Датум: <strong>{dateStr} год.</strong>
        </div>
        <div className="text-right">
          <span className="block text-[10px] uppercase text-[#57534e]">Потпис на подносител:</span>
          <span className="mt-6 block w-52 border-b border-[#292524]" />
        </div>
      </footer>
      <p className="mt-3 text-[10px] leading-relaxed text-[#78716c]">
        CivicAI · Подготвителен лист, не е официјален образец. Проверете ги пропишаните обрасци, таксите и условите
        кај институцијата пред поднесување.
      </p>
    </article>
  );
}
