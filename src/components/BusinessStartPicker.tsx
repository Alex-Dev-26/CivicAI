import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Landmark } from "lucide-react";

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
        {/* Clean Sketch Header */}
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

        <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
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
                  <p className="text-xs text-muted-foreground">
                    Изберете ги основните параметри за да ги подготвиме точните официјални обрасци.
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
                  <p className="font-semibold">Правни форми:</p>
                  <ul className="mt-1.5 space-y-1">
                    <li>
                      <strong>ДООЕЛ:</strong> 1 основач, ограничена одговорност.
                    </li>
                    <li>
                      <strong>ТП:</strong> Самостоен занаетчија/услуга, без основна главнина.
                    </li>
                    <li>
                      <strong>ДОО:</strong> 2+ партнери со Договор за основање.
                    </li>
                  </ul>
                </TooltipContent>
              </Tooltip>
            </div>

            {/* 1. Legal Entity Form */}
            <div className="mt-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                1. Правна форма
              </label>
              <div
                role="radiogroup"
                aria-label="Правна форма на бизнис"
                className="grid gap-2.5 sm:grid-cols-3"
              >
                {BUSINESS_TYPE_OPTIONS.map((opt) => {
                  const selected = config.entityType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() =>
                        onChange({ ...config, entityType: opt.id as BusinessEntityType })
                      }
                      className={`cursor-pointer rounded-xl border p-3.5 text-left transition-all ${
                        selected
                          ? "border-primary bg-interaction ring-1 ring-primary/25"
                          : "border-border bg-background hover:border-primary/35"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-base font-bold">{opt.shortLabel}</span>
                        {selected && <Check className="h-4 w-4 text-primary" />}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                        {opt.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Business Activity / Sector */}
            <div className="mt-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                2. Дејност на бизнисот
              </label>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {SECTOR_PRESETS.map((preset) => {
                  const selected = config.sector === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChange({ ...config, sector: preset.id })}
                      className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                        selected
                          ? "border-primary bg-interaction ring-1 ring-primary/25"
                          : "border-border bg-background hover:border-primary/35"
                      }`}
                    >
                      <span className="block text-xs font-bold">{preset.label}</span>
                      <span className="mt-0.5 block text-[10.5px] text-muted-foreground">
                        {preset.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Opt-In VAT (ДДВ-01) — only included if citizen agrees */}
            <div className="mt-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                3. Регистрација за ДДВ (Образец ДДВ-01)
              </label>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={!config.includeVat}
                  onClick={() => onChange({ ...config, includeVat: false })}
                  className={`cursor-pointer rounded-xl border p-3 text-left text-xs transition-all ${
                    !config.includeVat
                      ? "border-primary bg-interaction font-semibold ring-1 ring-primary/25"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  Не — само основна регистрација
                </button>
                <button
                  type="button"
                  aria-pressed={config.includeVat}
                  onClick={() => onChange({ ...config, includeVat: true })}
                  className={`cursor-pointer rounded-xl border p-3 text-left text-xs transition-all ${
                    config.includeVat
                      ? "border-primary bg-interaction font-semibold ring-1 ring-primary/25"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  Да — вклучи пријава за ДДВ (ДДВ-01)
                </button>
              </div>
            </div>

            {/* Optional 6th form checkbox (Образец ПП) */}
            <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5">
              <Checkbox
                id="include-pp-check"
                checked={config.includeAmendmentForm}
                onCheckedChange={(c) =>
                  onChange({ ...config, includeAmendmentForm: c === true })
                }
              />
              <label
                htmlFor="include-pp-check"
                className="cursor-pointer select-none text-xs text-muted-foreground"
              >
                Додај и дополнителен Образец ПП (за последователни промени во ЦРРСМ)
              </label>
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
