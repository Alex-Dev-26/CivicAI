import { ArrowLeft, ArrowRight, Baby, Check, HelpCircle, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ProfileMenu } from "@/components/ProfileMenu";
import {
  NEWBORN_BIRTH_ORDER_OPTIONS,
  NEWBORN_UNION_OPTIONS,
  hasNewbornAid,
  type NewbornCompilationConfig,
} from "@/lib/newborn-documents";

function YesNo({
  value,
  onChange,
  noLabel,
  yesLabel,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  noLabel: string;
  yesLabel: string;
}) {
  const base = "cursor-pointer rounded-xl border p-3 text-left text-xs transition-all";
  const on = "border-primary bg-interaction font-semibold ring-1 ring-primary/25";
  const off = "border-border bg-background text-muted-foreground";
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      <button type="button" aria-pressed={!value} onClick={() => onChange(false)} className={`${base} ${!value ? on : off}`}>
        {noLabel}
      </button>
      <button type="button" aria-pressed={value} onClick={() => onChange(true)} className={`${base} ${value ? on : off}`}>
        {yesLabel}
      </button>
    </div>
  );
}

export function NewbornStartPicker({
  config,
  onChange,
  onStartCompile,
  onBack,
}: {
  config: NewbornCompilationConfig;
  onChange: (next: NewbornCompilationConfig) => void;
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

        <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
          <Button variant="ghost" onClick={onBack} className="-ml-3 mb-4 rounded-xl">
            <ArrowLeft className="h-4 w-4" /> Назад кон разговорот
          </Button>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/40 text-primary">
                  <Baby className="h-5 w-5" />
                </span>
                <div>
                  <h1 className="font-serif text-2xl font-bold">Новороденче</h1>
                  <p className="text-xs text-muted-foreground">
                    Одговорете на четири прашања за да ги составиме подготвителните листови за вашето дете.
                  </p>
                </div>
              </div>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Кои листови се подготвуваат?"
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
                  <p className="font-semibold">Подготвителни листови:</p>
                  <ul className="mt-1.5 space-y-1">
                    <li>УВМК — упис во матична книга на родени</li>
                    <li>ФЗО — здравствено осигурување (ЗО-1)</li>
                    <li>ФЗО — избор на педијатар</li>
                    <li>ЦСР — еднократна помош, само за прво и второ дете (рок 3 месеци)</li>
                  </ul>
                  <p className="mt-2 text-muted-foreground">ЕМБГ на детето се доделува автоматски со уписот.</p>
                </TooltipContent>
              </Tooltip>
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                1. Кое дете по ред е?
              </label>
              <div role="radiogroup" aria-label="Кое дете по ред е?" className="grid gap-2.5 sm:grid-cols-3">
                {NEWBORN_BIRTH_ORDER_OPTIONS.map((opt) => {
                  const selected = config.birthOrder === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onChange({ ...config, birthOrder: opt.id })}
                      className={`cursor-pointer rounded-xl border p-3 text-left text-xs transition-all ${
                        selected
                          ? "border-primary bg-interaction font-semibold ring-1 ring-primary/25"
                          : "border-border bg-background text-muted-foreground hover:border-primary/35"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {!hasNewbornAid(config) && (
                <p role="status" className="mt-2 text-[11px] text-muted-foreground">
                  Еднократната помош е само за прво и второ живородено дете, па барањето за неа не се подготвува.
                </p>
              )}
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                2. Заедница на родителите
              </label>
              <div role="radiogroup" aria-label="Заедница на родителите" className="grid gap-2.5 sm:grid-cols-2">
                {NEWBORN_UNION_OPTIONS.map((opt) => {
                  const selected = config.union === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onChange({ ...config, union: opt.id })}
                      className={`cursor-pointer rounded-xl border p-3.5 text-left transition-all ${
                        selected
                          ? "border-primary bg-interaction ring-1 ring-primary/25"
                          : "border-border bg-background hover:border-primary/35"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-base font-bold">{opt.label}</span>
                        {selected && <Check className="h-4 w-4 text-primary" />}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{opt.tagline}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                3. Вработен родител (породилно отсуство)
              </label>
              <YesNo
                value={config.employedParent}
                onChange={(employedParent) => onChange({ ...config, employedParent })}
                noLabel="Не"
                yesLabel="Да — вклучи ФЗО надоместок на плата"
              />
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                4. Пасош за детето (до 4 год.)
              </label>
              <YesNo
                value={config.needsPassport}
                onChange={(needsPassport) => onChange({ ...config, needsPassport })}
                noLabel="Не"
                yesLabel="Да — вклучи МВР пријава за пасош"
              />
            </div>

            <div className="mt-7 flex justify-end">
              <Button type="button" onClick={onStartCompile} className="h-11 rounded-xl px-6 font-semibold">
                Подготви ги листовите <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
