import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  HelpCircle,
  Printer,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CITIZEN_FIELDS, type WalletField } from "@/lib/life-events";
import {
  buildFormsHtml,
  type CitizenWallet,
  type PreparedForm,
} from "@/lib/life-event-forms";
import {
  BUSINESS_TYPE_OPTIONS,
  DEFAULT_BUSINESS_PROFILE,
  buildTailoredBusinessEvent,
  prepareTailoredBusinessForms,
  validateBusinessWizardWallet,
  type BusinessEntityType,
  type BusinessWizardProfile,
} from "@/lib/business-wizard";
import { EMBG_MASK } from "@/lib/privacy";

const ENTITY_ICONS: Record<BusinessEntityType, typeof BriefcaseBusiness> = {
  dooel: BriefcaseBusiness,
  tp: UserRound,
  doo: Users,
};

function InfoTooltip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-muted/60 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-interaction hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent
        side="top"
        align="start"
        className="max-w-sm rounded-xl border border-border bg-popover p-3.5 text-xs leading-relaxed text-popover-foreground shadow-lg"
      >
        {children}
      </TooltipContent>
    </Tooltip>
  );
}

export function BusinessWizard({
  active = true,
  onClose,
}: {
  active?: boolean;
  onClose: () => void;
}) {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [profile, setProfile] = useState<BusinessWizardProfile>(DEFAULT_BUSINESS_PROFILE);
  const [wallet, setWallet] = useState<CitizenWallet>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reviewed, setReviewed] = useState(false);
  const [showEmbg, setShowEmbg] = useState(false);
  const [completedInstitutions, setCompletedInstitutions] = useState<string[]>([]);
  const [forms, setForms] = useState<PreparedForm[]>([]);
  const [notice, setNotice] = useState("");

  const tailoredEvent = useMemo(() => buildTailoredBusinessEvent(profile), [profile]);
  const selectedOption =
    BUSINESS_TYPE_OPTIONS.find((item) => item.id === profile.entityType) ??
    BUSINESS_TYPE_OPTIONS[0]!;

  const allRequiredFields = [...CITIZEN_FIELDS, ...tailoredEvent.fields].filter((f) => f.required);
  const filledRequiredCount = allRequiredFields.filter(
    (f) => (wallet[f.id] ?? "").trim().length > 0,
  ).length;

  function invalidateGenerated() {
    setForms([]);
    setReviewed(false);
    setNotice("");
  }

  function updateProfile<K extends keyof BusinessWizardProfile>(
    key: K,
    value: BusinessWizardProfile[K],
  ) {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setErrors({});
    invalidateGenerated();
  }

  function updateWalletValue(id: string, value: string) {
    setWallet((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => ({ ...prev, [id]: "" }));
    invalidateGenerated();
  }

  function clearAll() {
    setStep(0);
    setProfile(DEFAULT_BUSINESS_PROFILE);
    setWallet({});
    setErrors({});
    setReviewed(false);
    setShowEmbg(false);
    setCompletedInstitutions([]);
    setForms([]);
    setNotice("Личните податоци, изборите и генерираните документи се избришани.");
  }

  function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    const validation = validateBusinessWizardWallet(profile, wallet);
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      setNotice("Проверете ги означените задолжителни полиња.");
      return;
    }
    if (!reviewed) {
      setNotice("Потврдете дека ги прегледавте внесените податоци.");
      return;
    }
    const prepared = prepareTailoredBusinessForms(profile, wallet);
    setForms(prepared.forms);
    setNotice("");
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function downloadHtmlBundle() {
    if (!forms.length) return;
    const blob = new Blob([buildFormsHtml(tailoredEvent, forms)], {
      type: "text/html;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `CivicAI-biznis-${profile.entityType}-paket.html`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderFieldInput(field: WalletField) {
    const id = `biz-wallet-${field.id}`;
    const isEmbg = field.type === "embg";
    return (
      <div key={field.id} className="min-w-0">
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
          {field.label}
          {field.required && <span className="text-primary"> *</span>}
        </label>
        <div className="flex gap-2">
          <Input
            id={id}
            name={field.id}
            value={wallet[field.id] ?? ""}
            onChange={(e) => updateWalletValue(field.id, e.target.value)}
            type={isEmbg ? (showEmbg ? "text" : "password") : (field.type ?? "text")}
            inputMode={isEmbg ? "numeric" : field.type === "tel" ? "tel" : undefined}
            maxLength={isEmbg ? 13 : 160}
            autoComplete="off"
            required={field.required}
            aria-invalid={Boolean(errors[field.id])}
            aria-describedby={errors[field.id] ? `${id}-error` : undefined}
            className="h-11 min-w-0 rounded-xl bg-background"
          />
          {isEmbg && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-11 w-11 shrink-0 rounded-xl"
              onClick={() => setShowEmbg((shown) => !shown)}
              aria-label={showEmbg ? `Скриј ${field.label}` : `Прикажи ${field.label}`}
            >
              {showEmbg ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          )}
        </div>
        {errors[field.id] && (
          <p id={`${id}-error`} className="mt-1 text-xs text-destructive">
            {errors[field.id]}
          </p>
        )}
      </div>
    );
  }

  const wizardSteps = [
    {
      title: "Вид на бизнис",
      subtitle: `${selectedOption.shortLabel} · ${selectedOption.badges[0]}`,
    },
    {
      title: "Начин на работа",
      subtitle: `${profile.submissionChannel === "agent" ? "Преку агент" : "е-Регистрација"} · ${profile.vatPlan === "voluntary-vat" ? "Со ДДВ" : "Без ДДВ"}`,
    },
    {
      title: "Една пријава",
      subtitle: `${filledRequiredCount} / ${allRequiredFields.length} задолжителни полиња`,
    },
    {
      title: "Готов пакет",
      subtitle:
        forms.length > 0
          ? `${forms.length} пополнети документи`
          : `${tailoredEvent.ordered_steps.length} документи ќе се генерираат`,
    },
  ];

  if (!active) return null;

  return (
    <TooltipProvider delayDuration={100}>
      <main className="life-event-workspace mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Top Header */}
        <div className="workspace-controls">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button variant="ghost" onClick={onClose} className="-ml-3 rounded-xl">
              <ArrowLeft /> Назад кон разговорот
            </Button>
            <Button
              variant="ghost"
              onClick={clearAll}
              className="rounded-xl text-destructive hover:text-destructive"
            >
              <Trash2 /> Избриши податоци
            </Button>
          </div>

          <div className="mt-4 flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent/40 text-primary shadow-xs">
              <BriefcaseBusiness className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Едноставен старт на бизнис · Една пријава
              </p>
              <h1 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">
                Започнување бизнис без бирократија
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">
                Одговорете на неколку кратки прашања и добијте комплетен, пополнет пакет документи
                приспособен точно за вашиот вид на бизнис.
              </p>
            </div>
          </div>
        </div>

        {/* Two-Column Wizard + Right-Side Circle Progress Widget */}
        <div className="workspace-grid mt-8 grid min-w-0 items-start gap-8 lg:grid-cols-[1.45fr_0.75fr]">
          {/* Left Column: Active Wizard Card */}
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8">
            {/* STEP 1: Business Entity Type */}
            {step === 0 && (
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Прашање 1 од 3
                    </span>
                    <h2 className="mt-1 font-serif text-2xl font-bold">
                      Каков вид на бизнис започнувате?
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Изборот автоматски ги приспособува актот за основање и потребните прилози.
                    </p>
                  </div>
                  <InfoTooltip label="Што претставува секој вид на бизнис?">
                    <p className="font-semibold text-foreground">Што значи секоја форма?</p>
                    <ul className="mt-2 space-y-2">
                      <li>
                        <strong className="text-primary">ДООЕЛ:</strong> 1 основач, посебно правно
                        лице. Личниот имот е заштитен (ограничена одговорност).
                      </li>
                      <li>
                        <strong className="text-primary">ТП (Трговец поединец):</strong> 1 физичко
                        лице (занаетчија, услуга). Нема основачки влог, но одговарате со личниот
                        имот.
                      </li>
                      <li>
                        <strong className="text-primary">ДОО:</strong> 2 или повеќе партнери
                        (содружници) кои склучуваат Договор за основање и делат удели.
                      </li>
                    </ul>
                  </InfoTooltip>
                </div>

                <div className="mt-6 grid gap-3.5" role="radiogroup" aria-label="Вид на бизнис">
                  {BUSINESS_TYPE_OPTIONS.map((option) => {
                    const Icon = ENTITY_ICONS[option.id];
                    const selected = profile.entityType === option.id;
                    return (
                      <div
                        key={option.id}
                        role="radio"
                        aria-checked={selected}
                        tabIndex={0}
                        onClick={() => updateProfile("entityType", option.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            updateProfile("entityType", option.id);
                          }
                        }}
                        className={`group cursor-pointer rounded-2xl border p-4 transition-all sm:p-5 ${
                          selected
                            ? "border-primary bg-interaction shadow-xs ring-1 ring-primary/25"
                            : "border-border bg-background hover:border-primary/35 hover:bg-interaction/60"
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <span
                            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors ${
                              selected
                                ? "bg-primary text-primary-foreground"
                                : "bg-accent/30 text-primary"
                            }`}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-serif text-lg font-bold">
                                  {option.shortLabel}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  — {option.fullTitle}
                                </span>
                              </div>
                              <div
                                className="flex items-center gap-2"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <InfoTooltip label={`Повеќе за ${option.shortLabel}`}>
                                  <p className="font-semibold text-foreground">
                                    {option.shortLabel} — {option.fullTitle}
                                  </p>
                                  <p className="mt-1">{option.tooltipDetail}</p>
                                </InfoTooltip>
                                <span
                                  className={`grid h-6 w-6 place-items-center rounded-full border transition-colors ${
                                    selected
                                      ? "border-primary bg-primary text-primary-foreground"
                                      : "border-border bg-card"
                                  }`}
                                >
                                  {selected && <Check className="h-3.5 w-3.5" />}
                                </span>
                              </div>
                            </div>
                            <p className="mt-1.5 text-sm text-muted-foreground">{option.tagline}</p>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {option.badges.map((badge) => (
                                <span
                                  key={badge}
                                  className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-foreground/80"
                                >
                                  {badge}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-7 flex justify-end">
                  <Button
                    type="button"
                    onClick={() => setStep(1)}
                    className="h-11 rounded-xl px-6"
                  >
                    Продолжи <ArrowRight />
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 2: Quick Situational Questions */}
            {step === 1 && (
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Прашање 2 од 3
                    </span>
                    <h2 className="mt-1 font-serif text-2xl font-bold">
                      Три кратки прашања за вашиот план
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Ги вклучуваме само обрасците што навистина ви требаат.
                    </p>
                  </div>
                  <InfoTooltip label="Зошто се важни овие прашања?">
                    <p className="font-semibold text-foreground">Паметно филтрирање на документи</p>
                    <p className="mt-1">
                      Наместо да пополнувате непотребни пријави, CivicAI ги додава полномошното за
                      агент, ДДВ-01 образецот и ЗО-1 пријавата за вработување само ако се однесуваат
                      на вашиот случај.
                    </p>
                  </InfoTooltip>
                </div>

                <div className="mt-6 space-y-6">
                  {/* Question 2A */}
                  <div>
                    <p className="text-sm font-semibold">
                      1. Како планирате да ја поднесете пријавата во Централен регистар?
                    </p>
                    <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                      {(
                        [
                          {
                            id: "e-registration",
                            title: "Самостојно (е-Регистрација)",
                            desc: "Имам сопствен дигитален сертификат (е-потпис).",
                          },
                          {
                            id: "agent",
                            title: "Преку Регистрационен агент",
                            desc: "Сметководител или овластен агент поднесува за мене.",
                          },
                        ] as const
                      ).map((choice) => {
                        const active = profile.submissionChannel === choice.id;
                        return (
                          <button
                            key={choice.id}
                            type="button"
                            onClick={() => updateProfile("submissionChannel", choice.id)}
                            className={`rounded-xl border p-4 text-left transition-all ${
                              active
                                ? "border-primary bg-interaction ring-1 ring-primary/25"
                                : "border-border bg-background hover:border-primary/35"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold">{choice.title}</span>
                              {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">{choice.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Question 2B */}
                  <div>
                    <p className="text-sm font-semibold">
                      2. Дали веднаш пријавувате вработување во фирмата?
                    </p>
                    <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                      {(
                        [
                          {
                            id: "employing",
                            title: "Да, пријавувам работен однос",
                            desc: "Вклучи целосна ЗО-1 и М1 подготовка за ФЗО и ПИОМ.",
                          },
                          {
                            id: "founder-only",
                            title: "Не засега (само основач)",
                            desc: "Веќе сум осигуран по друг основ или ќе вработам подоцна.",
                          },
                        ] as const
                      ).map((choice) => {
                        const active = profile.employmentPlan === choice.id;
                        return (
                          <button
                            key={choice.id}
                            type="button"
                            onClick={() => updateProfile("employmentPlan", choice.id)}
                            className={`rounded-xl border p-4 text-left transition-all ${
                              active
                                ? "border-primary bg-interaction ring-1 ring-primary/25"
                                : "border-border bg-background hover:border-primary/35"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold">{choice.title}</span>
                              {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">{choice.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Question 2C */}
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">
                        3. Дали сакате веднаш да поднесете и пријава за ДДВ (ДДВ-01)?
                      </p>
                      <InfoTooltip label="Информација за ДДВ регистрација">
                        Секоја нова фирма автоматски добива даночен број (ЕДБ) преку ЦРРСМ. ДДВ
                        регистрацијата со образец ДДВ-01 е одделна постапка во УЈП (доброволна при
                        старт или задолжителна над законскиот праг).
                      </InfoTooltip>
                    </div>
                    <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                      {(
                        [
                          {
                            id: "standard",
                            title: "Не — само стандарден ЕДБ",
                            desc: "Најчесто при старт; без дополнителна ДДВ-01 пријава.",
                          },
                          {
                            id: "voluntary-vat",
                            title: "Да — додај ДДВ-01 пријава",
                            desc: "Додава посебно барање за ДДВ регистрација во УЈП.",
                          },
                        ] as const
                      ).map((choice) => {
                        const active = profile.vatPlan === choice.id;
                        return (
                          <button
                            key={choice.id}
                            type="button"
                            onClick={() => updateProfile("vatPlan", choice.id)}
                            className={`rounded-xl border p-4 text-left transition-all ${
                              active
                                ? "border-primary bg-interaction ring-1 ring-primary/25"
                                : "border-border bg-background hover:border-primary/35"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold">{choice.title}</span>
                              {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">{choice.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(0)}
                    className="h-11 rounded-xl"
                  >
                    <ArrowLeft /> Назад
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setStep(2)}
                    className="h-11 rounded-xl px-6"
                  >
                    Продолжи кон податоци <ArrowRight />
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 3: Single Application Input */}
            {step === 2 && (
              <form noValidate onSubmit={handleGenerate}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Чекор 3 од 3 · Една пријава
                    </span>
                    <h2 className="mt-1 font-serif text-2xl font-bold">
                      Внесете ги податоците само еднаш
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Автоматски ги распределуваме во сите {tailoredEvent.ordered_steps.length}{" "}
                      институционални документи за {selectedOption.shortLabel}.
                    </p>
                  </div>
                </div>

                <div
                  role="status"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-success/25 bg-success/10 p-3.5 text-sm text-success"
                >
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-semibold">
                      Zero-PII заштита: податоците остануваат само локално во прелистувачот
                    </p>
                    <p className="mt-0.5 text-xs">
                      Ниту ЕМБГ ниту името на фирмата не се запишуваат во база или ВИ (во разговор:{" "}
                      <span className="font-mono">{EMBG_MASK}</span>).
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <h3 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Податоци за основач / подносител
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {CITIZEN_FIELDS.map(renderFieldInput)}
                  </div>
                </div>

                <div className="mt-7 border-t border-border pt-6">
                  <h3 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Податоци за вашиот {selectedOption.shortLabel}
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {tailoredEvent.fields.map(renderFieldInput)}
                  </div>
                </div>

                <div className="mt-6 flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-3.5">
                  <Checkbox
                    id="biz-wallet-reviewed"
                    className="mt-0.5"
                    checked={reviewed}
                    onCheckedChange={(checked) => setReviewed(checked === true)}
                  />
                  <label htmlFor="biz-wallet-reviewed" className="cursor-pointer text-sm">
                    Ги проверив внесените податоци и разбирам дека генерираните документи се
                    подготвителни нацрти кои се проверуваат пред официјално поднесување.
                  </label>
                </div>

                {notice && (
                  <p role="status" className="mt-3 text-sm text-destructive">
                    {notice}
                  </p>
                )}

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(1)}
                    className="h-11 rounded-xl"
                  >
                    <ArrowLeft /> Назад
                  </Button>
                  <Button type="submit" className="h-11 rounded-xl px-6">
                    <Sparkles className="h-4 w-4" /> Генерирај комплетен пакет (
                    {tailoredEvent.ordered_steps.length} документи)
                  </Button>
                </div>
              </form>
            )}

            {/* STEP 4: Generated Summary & Guided Institutional Checklist */}
            {step === 3 && (
              <div>
                <div className="rounded-2xl border border-success/30 bg-success/10 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-success">
                          Пакетот е подготвен · {selectedOption.shortLabel}
                        </p>
                        <h2 className="mt-0.5 font-serif text-2xl font-bold text-foreground">
                          Сите {forms.length} документи се пополнети одеднаш
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Прегледајте ги чекорите по ред подолу, отпечатете ги како A4 PDF или
                          зачувајте офлајн HTML копија.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Button
                      type="button"
                      onClick={() => window.print()}
                      className="h-10 rounded-xl"
                    >
                      <Printer className="h-4 w-4" /> Печати / Зачувај PDF
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={downloadHtmlBundle}
                      className="h-10 rounded-xl bg-card"
                    >
                      <Download className="h-4 w-4" /> Преземи пакет (HTML)
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setStep(2)}
                      className="h-10 rounded-xl"
                    >
                      Измени податоци
                    </Button>
                  </div>
                </div>

                <div className="mt-7">
                  <h3 className="font-serif text-lg font-bold">
                    Вашиот институционален водич по редослед
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Штиклирајте ги чекорите како што ги завршувате (се чува само локално).
                  </p>

                  <ol className="mt-4 space-y-3">
                    {tailoredEvent.ordered_steps.map((instStep, idx) => {
                      const done = completedInstitutions.includes(instStep.id);
                      return (
                        <li
                          key={instStep.id}
                          className={`rounded-xl border p-4 transition-colors ${
                            done
                              ? "border-success/30 bg-success/5"
                              : "border-border bg-background"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <Checkbox
                              className="mt-1 h-5 w-5"
                              checked={done}
                              aria-label={`Завршено: ${instStep.title}`}
                              onCheckedChange={(checked) =>
                                setCompletedInstitutions((prev) =>
                                  checked === true
                                    ? [...prev.filter((id) => id !== instStep.id), instStep.id]
                                    : prev.filter((id) => id !== instStep.id),
                                )
                              }
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                                  Чекор {idx + 1} · {instStep.institution}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  Рок: {instStep.estimated_deadline}
                                </span>
                              </div>
                              <p
                                className={`mt-1 font-semibold ${done ? "text-success line-through" : ""}`}
                              >
                                {instStep.title}
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                {instStep.guidance}
                              </p>
                              {instStep.required_documents.length > 0 && (
                                <ul className="mt-2.5 flex flex-wrap gap-1.5">
                                  {instStep.required_documents.map((doc) => (
                                    <li
                                      key={doc}
                                      className="rounded-md border border-border bg-card px-2 py-0.5 text-xs text-foreground/85"
                                    >
                                      {doc}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              <a
                                href={instStep.source_url}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-primary underline"
                              >
                                Официјален извор <ArrowRight className="h-3 w-3" />
                              </a>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            )}

            {notice && step !== 2 && (
              <p role="status" className="mt-4 text-sm text-muted-foreground">
                {notice}
              </p>
            )}
          </div>

          {/* Right Column: Sticky Circle Progress Widget */}
          <aside
            aria-label="Напредок низ чекорите"
            className="rounded-2xl border border-border bg-card p-6 shadow-sm lg:sticky lg:top-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-lg font-bold">Вашиот напредок</h2>
              <span className="rounded-full bg-accent/35 px-2.5 py-0.5 text-xs font-semibold text-primary">
                Чекор {step + 1} од 4
              </span>
            </div>

            <ol className="mt-6">
              {wizardSteps.map((wStep, idx) => {
                const isCompleted = idx < step || (idx === 3 && forms.length > 0);
                const isCurrent = idx === step;
                const canJump = idx < step || (idx === 3 && forms.length > 0);
                const isLast = idx === wizardSteps.length - 1;

                return (
                  <li key={wStep.title} className="relative flex gap-4">
                    {/* Vertical Line + Circle */}
                    <div className="flex flex-col items-center">
                      <button
                        type="button"
                        disabled={!canJump}
                        onClick={() => {
                          if (canJump) setStep(idx as 0 | 1 | 2 | 3);
                        }}
                        aria-current={isCurrent ? "step" : undefined}
                        aria-label={`Чекор ${idx + 1}: ${wStep.title}`}
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold transition-all ${
                          isCurrent
                            ? "border-2 border-primary bg-primary text-primary-foreground ring-4 ring-primary/15"
                            : isCompleted
                              ? "cursor-pointer bg-success text-white hover:opacity-90"
                              : "border-2 border-border bg-background text-muted-foreground"
                        }`}
                      >
                        {isCompleted && !isCurrent ? (
                          <Check className="h-4 w-4 stroke-[2.5]" />
                        ) : (
                          idx + 1
                        )}
                      </button>
                      {!isLast && (
                        <span
                          className={`my-1 w-0.5 flex-1 rounded-full transition-colors ${
                            idx < step ? "min-h-8 bg-success" : "min-h-8 bg-border"
                          }`}
                        />
                      )}
                    </div>

                    {/* Step Title & Dynamic Summary */}
                    <div className={`min-w-0 pb-6 ${isLast ? "pb-0" : ""}`}>
                      <p
                        className={`text-sm font-semibold ${
                          isCurrent
                            ? "text-primary"
                            : isCompleted
                              ? "text-foreground"
                              : "text-muted-foreground"
                        }`}
                      >
                        {wStep.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{wStep.subtitle}</p>
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* Live Document Packet Preview inside Right Widget */}
            <div className="mt-6 rounded-xl border border-border bg-muted/40 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-foreground">
                <FileCheck2 className="h-4 w-4 text-primary" />
                <span>Во вашиот пакет ({tailoredEvent.ordered_steps.length})</span>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs text-muted-foreground">
                {tailoredEvent.ordered_steps.map((s, idx) => (
                  <li key={s.id} className="flex items-start gap-2">
                    <span className="font-semibold text-primary">{idx + 1}.</span>
                    <span className="min-w-0 flex-1">{s.form_template.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>

        {/* Full Tailored Paperwork Section (Visible on Step 4 & Formatted for A4 Print) */}
        {forms.length > 0 && (
          <section
            className="form-previews mt-10 border-t border-border pt-8"
            aria-labelledby="biz-forms-title"
          >
            <div className="workspace-controls mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 id="biz-forms-title" className="font-serif text-2xl font-bold">
                  Пополнета документација за {selectedOption.shortLabel}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {forms.length} подготвителни документи · Проверете ги пред официјално поднесување.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => window.print()} className="rounded-xl">
                  <Printer /> Печати / PDF
                </Button>
                <Button
                  variant="outline"
                  onClick={downloadHtmlBundle}
                  className="rounded-xl"
                >
                  <Download /> Преземи пакет (HTML)
                </Button>
              </div>
            </div>

            <div className="grid gap-6">
              {forms.map((form) => (
                <article
                  key={form.stepId}
                  className="prepared-form mx-auto w-full max-w-3xl rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-10"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      CivicAI · Пакет за основање ({selectedOption.shortLabel})
                    </p>
                    <span className="rounded-full bg-accent/35 px-2.5 py-0.5 text-xs font-medium text-primary">
                      Подготвителен нацрт — не е официјален образец
                    </span>
                  </div>
                  <p className="mt-6 text-sm font-semibold">До: {form.institution}</p>
                  <h3 className="mt-3 font-serif text-2xl font-bold">{form.title}</h3>
                  <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                    {form.fields.map((field) => (
                      <div key={field.label} className="min-w-0 border-b border-border pb-2">
                        <dt className="text-xs text-muted-foreground">{field.label}</dt>
                        <dd className="mt-1 break-words text-sm font-medium">
                          {field.value || "Не е внесено"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-6 text-sm leading-relaxed">{form.requestText}</p>
                  <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                    Овој подготвителен документ служи за организирано поднесување и не го заменува
                    пропишаниот електронски или шалтерски образец, прилозите или решението на
                    надлежната институција.
                  </p>
                  <a
                    href={form.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block break-words text-xs font-medium text-primary underline"
                  >
                    Официјален извор: {form.sourceUrl}
                  </a>
                  <div className="mt-10 flex flex-wrap justify-between gap-6 text-sm">
                    <span>Датум: {form.date}</span>
                    <span>Потпис: ______________________</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </TooltipProvider>
  );
}
