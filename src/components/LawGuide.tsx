import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { DocumentAssistant } from "@/components/DocumentAssistant";
import { GuideIcon } from "@/components/GuideIcon";
import { LawViewer } from "@/components/LawViewer";
import { LAW_PDF_URL, LAW_TITLE, OPEN_LAW_EVENT, type LawTarget } from "@/lib/law";

export function LawGuide({ page = 1, quote, back }: { page?: number; quote?: string | undefined; back?: ReactNode }) {
  const viewerRef = useRef<HTMLDivElement>(null);

  return (
    <main className="min-h-screen bg-background">
      <header className="flex items-center gap-3 border-b border-border px-5 py-2.5">
        {back}
        <GuideIcon open className="h-10 w-10 shrink-0" />
        <div className="min-w-0">
          <h1 className="font-serif text-lg font-bold">{LAW_TITLE}</h1>
          <p className="text-xs text-muted-foreground">
            Извор: Централен регистар, редакциски пречистен текст (измени заклучно со Сл. весник 215/21)
          </p>
        </div>
        <a className="ml-auto shrink-0 text-xs text-primary underline" href={LAW_PDF_URL} target="_blank" rel="noreferrer">
          Отвори PDF
        </a>
      </header>
      <div className="flex flex-col items-start gap-5 px-4 pb-6 lg:flex-row">
        <div ref={viewerRef} className="h-[calc(100vh-5.5rem)] w-full min-w-0 shrink-0 lg:shrink lg:flex-1">
          <LawViewer key={`${page}-${quote ?? ""}`} page={Math.min(page, 283)} quote={quote} />
        </div>
        <div className="w-full pt-3 lg:w-auto">
          <DocumentAssistant title={LAW_TITLE} paperRef={viewerRef} />
        </div>
      </div>
      <section className="mx-auto max-w-3xl space-y-2 px-5 pb-10 text-sm text-muted-foreground">
        <h2 className="font-serif text-lg font-bold text-foreground">Како функционира студиото за документи</h2>
        <p><strong>Директен внес:</strong> кликнете на кое било поле во документот и пишувајте директно.</p>
        <p><strong>ВИ пополнување:</strong> сивите полиња се предлози од вашиот профил. Податоците за детето никогаш не се зачувуваат.</p>
        <p><strong>Споделени податоци:</strong> основачот, називот, седиштето, управителот, дејноста и телефонот се внесуваат еднаш и се синхронизираат низ пакетот.</p>
        <p><strong>Прашај го CivicAI:</strong> селектирајте текст во документот или во законот.</p>
        <p><strong>Правен основ на бизнис пакетот:</strong> ЗТД чл. 170 став 3 (изјава за основање), чл. 29 и 32 (изјави од основачите), чл. 183 (изјава од управителот); ДДВ-01 по Законот за данокот на додадена вредност; АХВ по Законот за безбедност на храната, чл. 48, 49 и 51.</p>
      </section>
    </main>
  );
}

/** Shows the guide over the current page, so filled documents are not lost. */
export function LawOverlay() {
  const [target, setTarget] = useState<LawTarget | null>(null);

  useEffect(() => {
    const open = (event: Event) => {
      event.preventDefault();
      setTarget((event as CustomEvent<LawTarget>).detail);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTarget(null);
    };
    window.addEventListener(OPEN_LAW_EVENT, open);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_LAW_EVENT, open);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!target) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label={LAW_TITLE} className="fixed inset-0 z-50 overflow-y-auto bg-background print:hidden">
      <LawGuide
        page={target.page}
        quote={target.quote}
        back={
          <button
            type="button"
            onClick={(event: MouseEvent) => {
              event.preventDefault();
              setTarget(null);
            }}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold hover:border-primary"
          >
            <ArrowLeft className="h-4 w-4" /> Назад
          </button>
        }
      />
    </div>
  );
}
