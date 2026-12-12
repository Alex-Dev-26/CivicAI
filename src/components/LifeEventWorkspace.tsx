import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Download, Eye, EyeOff, FileText, Printer, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { CITIZEN_FIELDS, LIFE_EVENTS, type LifeEvent, type LifeEventId, type WalletField } from "@/lib/life-events";
import { buildFormsHtml, prepareLifeEventForms, validateWallet, type CitizenWallet, type PreparedForm } from "@/lib/life-event-forms";
import { EMBG_MASK } from "@/lib/privacy";
import { BusinessDocumentStudio } from "@/components/BusinessDocumentStudio";
import { NewbornDocumentStudio } from "@/components/NewbornDocumentStudio";
import { Chat } from "@/components/Chat";

const SITUATION_CHIPS = [
  "Ја изгубив личната карта",
  "Ми истекува пасошот",
  "Сакам возачка дозвола",
  "Останав без работа",
];

export function LifeEventSelector({
  onSelect,
  onCustomSituation,
}: {
  onSelect: (id: LifeEventId) => void;
  onCustomSituation?: () => void;
}) {
  const featuredEvents = LIFE_EVENTS.filter((e) => e.id === "novorodence" || e.id === "nov-biznis");

  return (
    <section className="mt-12" aria-labelledby="life-events-title">
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <h2 id="life-events-title" className="font-serif text-lg font-bold tracking-tight text-foreground">
          Водени животни настани
        </h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {featuredEvents.map((event) => (
          <button
            key={event.id}
            type="button"
            onClick={() => onSelect(event.id)}
            className="group flex h-full cursor-pointer flex-col justify-between rounded-2xl border border-border bg-card p-6 text-left shadow-[0_4px_20px_rgb(15,23,42,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_10px_28px_rgb(15,23,42,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div>
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <event.icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-serif text-lg font-bold text-foreground">{event.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {event.id === "novorodence"
                  ? "Упис, ЕМБГ, здравствено осигурување, педијатар и рокови."
                  : "Образец ПО, акти по ЗТД, ДДВ-01 и секторски барања."}
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              Отвори водич <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        ))}

        <button
          type="button"
          onClick={() => (onCustomSituation ? onCustomSituation() : onSelect("licni-dokumenti"))}
          className="group flex h-full cursor-pointer flex-col justify-between rounded-2xl border border-border bg-card p-6 text-left shadow-[0_4px_20px_rgb(15,23,42,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_10px_28px_rgb(15,23,42,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div>
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Sparkles className="h-6 w-6" />
            </span>
            <h3 className="mt-4 font-serif text-lg font-bold text-foreground">
              Опиши ја твојата ситуација
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              CivicAI ти составува чекори со извори
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            Опиши ситуација <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      </div>
    </section>
  );
}

export function CustomSituationView({
  onClose,
  onLifeEvent,
}: {
  onClose: () => void;
  onLifeEvent: (id: LifeEventId) => void;
}) {
  const [preset, setPreset] = useState<{ text: string; id: number } | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Button variant="ghost" onClick={onClose} className="-ml-3 mb-6 rounded-xl">
        <ArrowLeft className="h-4 w-4" /> Назад кон почетната
      </Button>

      <div className="text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-accent text-primary">
          <Sparkles className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Опиши ја твојата ситуација
        </h1>
        <p className="mt-2 text-base text-muted-foreground">
          CivicAI ти составува чекори со извори
        </p>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {SITUATION_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={busy}
            onClick={() => setPreset((prev) => ({ text: chip, id: (prev?.id ?? 0) + 1 }))}
            className="cursor-pointer rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-foreground shadow-2xs transition-all hover:border-primary/40 hover:bg-interaction hover:text-primary disabled:opacity-50"
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="mt-6">
        <Chat
          preset={preset}
          onBusyChange={setBusy}
          onLifeEvent={onLifeEvent}
          placeholder="Опишете што ви се случи или што ви треба (можете и со глас или слика)…"
          emptyHint="Изберете пример погоре или опишете ја вашата ситуација — CivicAI ќе ви даде чекори, документи и официјални извори."
          className="h-[58vh]"
        />
      </div>
    </main>
  );
}

// Always mounted by the page: closing the view retains data only in React memory.
// No session storage, database, network calls or model inputs contain wallet values.
export function LifeEventWorkspace({ event, onClose }: { event: LifeEvent | undefined; onClose: () => void }) {
  const [wallet, setWallet] = useState<CitizenWallet>({});
  const [completed, setCompleted] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reviewed, setReviewed] = useState(false);
  const [showEmbg, setShowEmbg] = useState(false);
  const [generated, setGenerated] = useState<{ eventId: LifeEventId; forms: PreparedForm[] } | null>(null);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (event) window.scrollTo({ top: 0, behavior: "instant" });
  }, [event?.id]);
  const forms = event && generated?.eventId === event.id ? generated.forms : [];
  const done = event ? event.ordered_steps.filter((step) => completed.includes(step.id)).length : 0;

  function updateValue(id: string, value: string) {
    setWallet((previous) => ({ ...previous, [id]: value }));
    setGenerated(null);
    setReviewed(false);
    setErrors((previous) => ({ ...previous, [id]: "" }));
    setNotice("");
  }

  function clearData() {
    setWallet({}); setCompleted([]); setExpanded(null); setErrors({});
    setReviewed(false); setShowEmbg(false); setGenerated(null);
    setNotice("Личните податоци, напредокот и подготвените обрасци се избришани.");
  }

  function generateForms(active: LifeEvent) {
    const validation = validateWallet(active, wallet);
    setErrors(validation);
    if (Object.keys(validation).length) {
      setNotice("Проверете ги означените полиња.");
      return;
    }
    if (!reviewed) { setNotice("Потврдете дека ги проверивте внесените податоци."); return; }
    setGenerated({ eventId: active.id, forms: prepareLifeEventForms(active, wallet) });
    setNotice(`Подготвени се сите ${active.ordered_steps.length} барања. Ниту едно не е испратено до институција.`);
  }

  function downloadForms(active: LifeEvent) {
    if (!forms.length) return;
    const blob = new Blob([buildFormsHtml(active, forms)], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = `CivicAI-${active.id}-baranja.html`;
    link.click();
    // Give the browser time to start the download before releasing the local URL.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function fieldInput(field: WalletField) {
    const id = `wallet-${field.id}`;
    const embg = field.type === "embg";
    return (
      <div key={field.id} className="min-w-0">
        <label htmlFor={id} className="mb-2 block text-sm font-medium">{field.label}{field.required && <span className="text-primary"> *</span>}</label>
        <div className="flex gap-2">
          <Input id={id} name={field.id} value={wallet[field.id] ?? ""} onChange={(e) => updateValue(field.id, e.target.value)} type={embg ? (showEmbg ? "text" : "password") : field.type ?? "text"} inputMode={embg ? "numeric" : field.type === "tel" ? "tel" : undefined} maxLength={embg ? 13 : 150} autoComplete="off" required={field.required} aria-invalid={Boolean(errors[field.id])} aria-describedby={errors[field.id] ? `${id}-error` : undefined} className="h-11 min-w-0 bg-background" />
          {embg && <Button type="button" variant="outline" size="icon" className="h-11 w-11 shrink-0" onClick={() => setShowEmbg((shown) => !shown)} aria-label={showEmbg ? `Скриј ${field.label}` : `Прикажи ${field.label}`} title={showEmbg ? "Скриј ЕМБГ" : "Прикажи ЕМБГ"}>{showEmbg ? <EyeOff /> : <Eye />}</Button>}
        </div>
        {errors[field.id] && <p id={`${id}-error`} className="mt-1 text-xs text-destructive">{errors[field.id]}</p>}
      </div>
    );
  }

  return (
    <>
      <BusinessDocumentStudio active={event?.id === "nov-biznis"} onClose={onClose} />
      <NewbornDocumentStudio active={event?.id === "novorodence"} onClose={onClose} />
      {event && event.id !== "nov-biznis" && event.id !== "novorodence" && (
    <main className="life-event-workspace mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="workspace-controls">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" onClick={onClose} className="-ml-3"><ArrowLeft /> Назад кон разговорот</Button>
          <Button variant="ghost" onClick={clearData} className="text-destructive"><Trash2 /> Избриши податоци</Button>
        </div>
        <div className="mt-5 flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-accent/40 text-primary"><event.icon className="h-6 w-6" /></span>
          <div className="min-w-0"><p className="text-xs font-semibold uppercase text-primary">Животни настани</p><h1 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">{event.title}</h1><p className="mt-2 text-muted-foreground">{event.description}</p></div>
        </div>
        <p className="mt-5 border-l-2 border-accent pl-3 text-sm text-muted-foreground">Подготвителни барања, не официјални обрасци. Проверете ги пропишаните обрасци, актуелните такси и услови кај институциите пред поднесување.</p>
      </div>

      <div className="workspace-grid mt-8 grid min-w-0 gap-8 lg:grid-cols-[0.85fr_1.4fr]">
        <aside className="workspace-sidebar min-w-0">
          <div className="flex items-center justify-between gap-3"><h2 className="font-serif text-xl font-bold">Институционални чекори</h2><span role="status" className="shrink-0 text-sm font-semibold text-primary">{done} / {event.ordered_steps.length}</span></div>
          <div className="mt-3 flex gap-1.5" role="progressbar" aria-label="Завршени чекори" aria-valuemin={0} aria-valuemax={event.ordered_steps.length} aria-valuenow={done}>
            {event.ordered_steps.map((step) => <span key={step.id} className={`h-1.5 flex-1 rounded-sm ${completed.includes(step.id) ? "bg-success" : "bg-border"}`} />)}
          </div>
          <ol className="mt-5 divide-y divide-border">
            {event.ordered_steps.map((step, index) => {
              const isDone = completed.includes(step.id);
              const isOpen = expanded ? expanded === step.id : index === 0;
              return (
                <li key={step.id} className="py-4">
                  <div className="flex items-start gap-3">
                    <Checkbox className="mt-4 h-5 w-5" aria-label={`Завршено: ${step.title}`} checked={isDone} onCheckedChange={(checked) => setCompleted((previous) => checked === true ? [...previous.filter((id) => id !== step.id), step.id] : previous.filter((id) => id !== step.id))} />
                    <Button variant="ghost" onClick={() => setExpanded(isOpen ? "closed" : step.id)} aria-expanded={isOpen} aria-controls={`step-${step.id}`} className="h-auto min-h-14 min-w-0 flex-1 items-start justify-between gap-2 whitespace-normal px-0 py-2 text-left">
                      <span className="min-w-0"><span className="block text-xs font-normal text-muted-foreground">Чекор {index + 1}</span><span className={`mt-1 block ${isDone ? "text-success" : "text-foreground"}`}>{step.title}</span><span className="mt-1 block text-xs font-normal text-muted-foreground">{step.institution}</span></span><ChevronDown className={`mt-2 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </Button>
                  </div>
                  {isOpen && <div id={`step-${step.id}`} className="mt-3 space-y-4 pl-8 text-sm">
                    <div><h3 className="font-semibold">Потребни документи</h3>{step.required_documents.length ? <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">{step.required_documents.map((document) => <li key={document}>{document}</li>)}</ul> : <p className="mt-2 text-muted-foreground">Точниот список не е потврден. Проверете го со надлежната служба.</p>}</div>
                    <dl className="space-y-2"><div><dt className="font-semibold">Проценета такса</dt><dd className="mt-1 text-muted-foreground">{step.estimated_fee}</dd></div><div><dt className="font-semibold">Рок</dt><dd className="mt-1 text-muted-foreground">{step.estimated_deadline}</dd></div></dl>
                    <p className="text-muted-foreground">{step.guidance}</p><a href={step.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline">Официјална информација <ArrowRight className="h-3 w-3" /></a>
                  </div>}
                </li>
              );
            })}
          </ol>
        </aside>

        <section className="citizen-wallet min-w-0 border-t border-border pt-6 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0" aria-labelledby="wallet-title">
          <h2 id="wallet-title" className="font-serif text-xl font-bold">Мои податоци</h2>
          <p className="mt-2 text-sm text-muted-foreground">Само во оваа отворена страница. Повторното вчитување ги брише податоците.</p>
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-success/25 bg-success/10 p-3 text-sm text-success" role="status"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" /><div><p className="font-semibold">Штит за приватност активен: ЕМБГ не се испраќа до ВИ</p><p className="mt-1 break-words text-xs">Во разговорот: <span className="font-mono">{EMBG_MASK}</span></p></div></div>
          <form noValidate className="mt-6" onSubmit={(e) => { e.preventDefault(); generateForms(event); }}>
            <div className="grid gap-4 sm:grid-cols-2">{CITIZEN_FIELDS.map(fieldInput)}</div>
            <h3 className="mb-4 mt-7 border-t border-border pt-5 text-sm font-semibold">Податоци за настанот</h3>
            <div className="grid gap-4 sm:grid-cols-2">{event.fields.map(fieldInput)}</div>
            <div className="mt-6 flex items-start gap-3"><Checkbox id="wallet-reviewed" className="mt-0.5" checked={reviewed} onCheckedChange={(checked) => setReviewed(checked === true)} /><label htmlFor="wallet-reviewed" className="text-sm">Ги проверив внесените податоци. Ова не потврдува идентитет или право на услуга.</label></div>
            <Button type="submit" className="mt-5 h-auto min-h-12 w-full gap-2 whitespace-normal py-3"><FileText className="shrink-0" /> Пополни ги сите обрасци одеднаш</Button>
            {notice && <p role="status" className="mt-3 text-sm text-muted-foreground">{notice}</p>}
          </form>
        </section>
      </div>

      {forms.length > 0 && <section className="form-previews mt-10 border-t border-border pt-6" aria-labelledby="forms-title">
        <div className="workspace-controls mb-6 flex flex-wrap items-center justify-between gap-4"><div><h2 id="forms-title" className="font-serif text-2xl font-bold">Подготвени барања</h2><p className="mt-1 text-sm text-muted-foreground">{forms.length} документи · Личните податоци се вклучени во преземената копија.</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => window.print()}><Printer /> Печати / PDF</Button><Button variant="outline" onClick={() => downloadForms(event)}><Download /> Преземи пакет (HTML)</Button></div></div>
        <div className="grid gap-6">{forms.map((form) => <FormPreview key={form.stepId} form={form} />)}</div>
      </section>}
    </main>
      )}
    </>
  );
}

function FormPreview({ form }: { form: PreparedForm }) {
  return (
    <article className="prepared-form mx-auto w-full max-w-3xl rounded-lg border border-border bg-card p-5 sm:p-10">
      <p className="text-xs font-semibold uppercase text-muted-foreground">CivicAI · Подготовка за поднесување</p>
      <p className="mt-1 text-xs text-primary">Не е официјален образец</p>
      <p className="mt-6 text-sm font-semibold">До: {form.institution}</p>
      <h3 className="mt-4 font-serif text-2xl font-bold">{form.title}</h3>
      <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">{form.fields.map((field) => <div key={field.label} className="min-w-0 border-b border-border pb-2"><dt className="text-xs text-muted-foreground">{field.label}</dt><dd className="mt-1 break-words text-sm">{field.value || "Не е внесено"}</dd></div>)}</dl>
      <p className="mt-6 text-sm leading-relaxed">{form.requestText}</p>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Овој подготвителен документ не го заменува пропишаниот образец, потребните прилози или одлуката на институцијата. Проверете ја точната постапка пред поднесување.</p>
      <a href={form.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 block break-words text-xs text-primary underline">Официјална информација</a>
      <div className="mt-10 flex flex-wrap justify-between gap-6 text-sm"><span>Датум: {form.date}</span><span>Потпис: __________________</span></div>
    </article>
  );
}