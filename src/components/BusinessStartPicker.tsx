import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, HelpCircle, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { BUSINESS_TYPE_OPTIONS, type BusinessEntityType } from "@/lib/business-wizard";
import {
  SECTOR_PRESETS,
  type BusinessCompilationConfig,
} from "@/lib/business-documents";
import { ProfileMenu } from "@/components/ProfileMenu";

export function BusinessStartPicker({
  config,
  onChange,
  onStartCompile,
  onBack,
}: {
  config: BusinessCompilationConfig;
  onChange: (next: BusinessCompilationConfig) => void;
  onStartCompile: () => void;
  onBack: () => void;
}) {
  return (
    <TooltipProvider delayDuration={100}>
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-card/60">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3.5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-2 text-foreground hover:opacity-80"
            >
              <Landmark className="h-5 w-5 text-primary" />
              <span className="font-serif text-lg font-bold">CivicAI</span>
            </button>
            <ProfileMenu />
          </div>
        </header>

        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <Button variant="ghost" onClick={onBack} className="-ml-3 mb-4 rounded-xl">
            <ArrowLeft className="h-4 w-4" /> Назад кон разговорот
          </Button>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/40 text-primary">
                  <BriefcaseBusiness className="h-5 w-5" />
                </span>
                <div>
                  <h1 className="font-serif text-2xl font-bold">Започнување нов бизнис</h1>
                  <p className="whitespace-normal break-words text-xs text-muted-foreground">
                    Изберете правна форма, дејност и регистрација за ДДВ за да го подготвиме целиот пакет документи.
                  </p>
                </div>
              </div>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Што претставува секој вид на бизнис?"
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary"
                  >
                    <HelpCircle className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  align="end"
                  className="max-w-xs rounded-xl border border-border bg-popover p-3 text-xs leading-relaxed text-popover-foreground shadow-lg"
                >
                  <p className="font-semibold">Правни форми (ЗТД):</p>
                  <ul className="mt-1.5 space-y-1">
                    <li>
                      <strong>ТП:</strong> 1 физичко лице, лична одговорност.
                    </li>
                    <li>
                      <strong>ДООЕЛ:</strong> 1 сопственик, ограничена одговорност.
                    </li>
                    <li>
                      <strong>ДОО:</strong> 2 или повеќе содружници со Договор за основање.
                    </li>
                    <li>
                      <strong>ПДОО:</strong> 1 до 3 физички лица, главнина од 1 евро.
                    </li>
                  </ul>
                </TooltipContent>
              </Tooltip>
            </div>

            {/* Q1: Правна форма — Selectable Comparison Table */}
            <div className="mt-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                1. Правна форма
              </label>
              <div className="overflow-x-auto rounded-xl border border-border bg-background">
                <table className="w-full border-collapse text-left text-xs" aria-label="Правна форма">
                  <thead>
                    <tr className="border-b border-border bg-muted/45 text-[11px] font-bold text-muted-foreground">
                      <th scope="col" className="px-3.5 py-2.5">
                        Правна форма
                      </th>
                      <th scope="col" className="px-3 py-2.5">
                        Сопственици
                      </th>
                      <th scope="col" className="px-3 py-2.5">
                        Одговорност
                      </th>
                      <th scope="col" className="px-3.5 py-2.5">
                        Најчесто соодветна за
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {BUSINESS_TYPE_OPTIONS.map((opt) => {
                      const selected = config.entityType === opt.id;
                      const selectRow = () =>
                        onChange({ ...config, entityType: opt.id as BusinessEntityType });
                      return (
                        <tr
                          key={opt.id}
                          onClick={selectRow}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              selectRow();
                            }
                          }}
                          tabIndex={0}
                          aria-selected={selected}
                          className={`cursor-pointer border-b border-border last:border-b-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                            selected ? "bg-interaction" : "hover:bg-muted/30"
                          }`}
                        >
                          <td className="px-3.5 py-3 align-top">
                            <div className="flex items-center gap-2.5">
                              <input
                                type="radio"
                                name="business-entity-type"
                                aria-label={opt.shortLabel}
                                checked={selected}
                                onChange={selectRow}
                                className="sr-only"
                              />
                              <span
                                aria-hidden="true"
                                className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors ${
                                  selected
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-muted-foreground/50 bg-background"
                                }`}
                              >
                                {selected && <Check className="h-2.5 w-2.5 stroke-[3.5]" />}
                              </span>
                              <span className="font-serif text-sm font-bold text-foreground">
                                {opt.shortLabel}
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-normal break-words px-3 py-3 align-top text-foreground">
                            {opt.owners}
                          </td>
                          <td className="whitespace-normal break-words px-3 py-3 align-top text-foreground">
                            {opt.liability}
                          </td>
                          <td className="whitespace-normal break-words px-3.5 py-3 align-top leading-relaxed text-muted-foreground">
                            {opt.bestFor}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Q2: Дејност */}
            <div className="mt-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                2. Дејност
              </label>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {SECTOR_PRESETS.map((preset) => {
                  const selected = config.sector === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onChange({ ...config, sector: preset.id })}
                      className={`cursor-pointer rounded-xl border p-3.5 text-left transition-all ${
                        selected
                          ? "border-primary bg-interaction ring-1 ring-primary/25"
                          : "border-border bg-background hover:border-primary/35"
                      }`}
                    >
                      <span className="block whitespace-normal break-words text-xs font-bold text-foreground">
                        {preset.label}
                      </span>
                      <span className="mt-1 block whitespace-normal break-words text-[11px] leading-relaxed text-muted-foreground">
                        {preset.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Q3: Регистрација за ДДВ */}
            <div className="mt-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                3. Регистрација за ДДВ
              </label>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={!config.includeVat}
                  onClick={() => onChange({ ...config, includeVat: false })}
                  className={`cursor-pointer rounded-xl border p-3.5 text-left text-xs transition-all ${
                    !config.includeVat
                      ? "border-primary bg-interaction ring-1 ring-primary/25"
                      : "border-border bg-background hover:border-primary/35"
                  }`}
                >
                  <span className="block whitespace-normal break-words font-bold text-foreground">
                    Не
                  </span>
                  <span className="mt-1 block whitespace-normal break-words text-[11px] leading-relaxed text-muted-foreground">
                    задолжителна кога прометот ќе надмине 2.000.000 денари
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={config.includeVat}
                  onClick={() => onChange({ ...config, includeVat: true })}
                  className={`cursor-pointer rounded-xl border p-3.5 text-left text-xs transition-all ${
                    config.includeVat
                      ? "border-primary bg-interaction ring-1 ring-primary/25"
                      : "border-border bg-background hover:border-primary/35"
                  }`}
                >
                  <span className="block whitespace-normal break-words font-bold text-foreground">
                    Да
                  </span>
                  <span className="mt-1 block whitespace-normal break-words text-[11px] leading-relaxed text-muted-foreground">
                    доброволна регистрација
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-7 flex justify-end">
              <Button
                type="button"
                onClick={onStartCompile}
                className="h-11 rounded-xl px-6 font-semibold"
              >
                Компајлирај потребни документи <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
