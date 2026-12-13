import { useMemo } from "react";
import { AlertTriangle, CalendarDays, CalendarPlus, CheckCircle2, Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  hasNewbornAid,
  type NewbornCompilationConfig,
  type NewbornDocumentId,
  type NewbornDocumentSpec,
} from "@/lib/newborn-documents";
import {
  RELATIVE_DEADLINES,
  buildNewbornCalendarIcs,
  buildNewbornDeadlines,
  buildNewbornVisits,
  describeDaysLeft,
  parseBirthDate,
  startOfTodayUtc,
  toIsoDateString,
  toLocalDateString,
  withStatus,
  type DeadlineStatus,
} from "@/lib/newborn-plan";

const STATUS_STYLES: Record<DeadlineStatus, string> = {
  overdue: "border-red-300 bg-red-50 text-red-800",
  soon: "border-amber-300 bg-amber-50 text-amber-900",
  upcoming: "border-emerald-200 bg-emerald-50 text-emerald-900",
};

function StatusIcon({ status }: { status: DeadlineStatus }) {
  if (status === "overdue") return <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" />;
  if (status === "soon") return <Clock className="h-4 w-4 shrink-0 text-amber-700" />;
  return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />;
}

function downloadIcs(content: string) {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "civicai-novorodence-rokovi.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * "План и рокови": personal deadlines from the birth date, a visit plan grouped by
 * institution, and a calendar export. The birth date stays in React memory only.
 */
export function NewbornPlanPanel({
  config,
  compiledDocs,
  birthDateValue,
  onBirthDateChange,
  onOpenDocument,
}: {
  config: NewbornCompilationConfig;
  compiledDocs: NewbornDocumentSpec[];
  birthDateValue: string;
  onBirthDateChange: (value: string) => void;
  onOpenDocument: (doc: NewbornDocumentSpec) => void;
}) {
  const birth = parseBirthDate(birthDateValue);
  const today = startOfTodayUtc();
  const deadlines = birth ? withStatus(buildNewbornDeadlines(birth, hasNewbornAid(config)), today) : [];
  const visits = useMemo(() => buildNewbornVisits(config), [config]);
  const compiledIds = new Set<NewbornDocumentId>(compiledDocs.map((d) => d.id));
  const relative = compiledDocs.flatMap((doc) => {
    const text = RELATIVE_DEADLINES[doc.id];
    return text ? [{ doc, text }] : [];
  });
  const urgent = deadlines.filter((d) => d.kind === "deadline" && d.status !== "upcoming").length;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="rounded-xl">
          <CalendarDays className="h-4 w-4" /> План и рокови
          {urgent > 0 && (
            <span className="ml-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
              {urgent}
            </span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">План и рокови за новороденчето</DialogTitle>
          <DialogDescription>
            Внесете го датумот на раѓање и CivicAI ќе ги пресмета вашите рокови и ќе ги групира посетите по институција.
          </DialogDescription>
        </DialogHeader>

        <label className="mt-1 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/30 p-3 text-sm font-semibold">
          Датум на раѓање на детето
          <input
            type="date"
            aria-label="Датум на раѓање за пресметка на роковите"
            value={birth ? toIsoDateString(birth) : ""}
            max={toIsoDateString(today)}
            onChange={(e) => {
              const parsed = parseBirthDate(e.target.value);
              onBirthDateChange(parsed ? toLocalDateString(parsed) : "");
            }}
            className="rounded-lg border border-border bg-background px-2 py-1 text-sm font-normal"
          />
          <span className="text-xs font-normal text-muted-foreground">Се пополнува и во документите. Не се зачувува.</span>
        </label>

        <section aria-labelledby="newborn-deadlines-title" className="mt-4">
          <h3 id="newborn-deadlines-title" className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            1. Вашите рокови
          </h3>
          {!birth ? (
            <p className="text-sm text-muted-foreground">Внесете датум на раѓање за да ги видите точните датуми.</p>
          ) : (
            <ul className="space-y-2">
              {deadlines.map((d) => (
                <li key={d.id} className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${STATUS_STYLES[d.status]}`}>
                  <StatusIcon status={d.status} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold">{d.title}</span>
                      <span className="whitespace-nowrap font-mono text-xs font-bold">
                        {d.kind === "reminder" ? "околу " : "до "}
                        {toLocalDateString(d.date)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs opacity-90">
                      {d.status === "overdue" ? d.overdueNote : `${describeDaysLeft(d.daysLeft)}. ${d.note}`}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {relative.length > 0 && (
            <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
              {relative.map(({ doc, text }) => (
                <li key={doc.id}>
                  <strong>{doc.codeBadge}:</strong> {text}
                </li>
              ))}
            </ul>
          )}
          <Button
            type="button"
            className="mt-3 rounded-xl"
            disabled={!birth}
            onClick={() => birth && downloadIcs(buildNewbornCalendarIcs(birth, new Date(), hasNewbornAid(config)))}
          >
            <CalendarPlus className="h-4 w-4" /> Додај ги роковите во календар (.ics)
          </Button>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Потсетник 3 дена пред секој рок. Календарот не содржи име ниту ЕМБГ на детето.
          </p>
        </section>

        <section aria-labelledby="newborn-visits-title" className="mt-6">
          <h3 id="newborn-visits-title" className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            2. План за посети ({visits.length} {visits.length === 1 ? "место" : "места"})
          </h3>
          <ol className="space-y-3">
            {visits.map((visit, idx) => (
              <li key={visit.id} className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-semibold">
                      <MapPin className="h-3.5 w-3.5 text-primary" /> {visit.place}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {visit.docIds
                        .filter((id) => compiledIds.has(id))
                        .map((id) => {
                          const doc = compiledDocs.find((d) => d.id === id)!;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => onOpenDocument(doc)}
                              className="cursor-pointer rounded-full border border-primary/30 bg-interaction px-2.5 py-0.5 text-[11px] font-semibold text-primary hover:border-primary"
                            >
                              {doc.codeBadge} →
                            </button>
                          );
                        })}
                    </div>
                    <p className="mt-2 text-[11px] font-bold uppercase text-muted-foreground">Понесете:</p>
                    <ul className="ml-4 list-disc text-xs">
                      {visit.bring.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                    <p className="mt-1.5 text-xs italic text-muted-foreground">{visit.tip}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          Роковите се од официјалните извори (УВМК, ФЗО, ЦСР). CivicAI е помошна алатка: проверете кај институцијата пред
          поднесување.
        </p>
      </DialogContent>
    </Dialog>
  );
}
