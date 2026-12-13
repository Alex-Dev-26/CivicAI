import { CircleAlert, CircleCheck, X } from "lucide-react";
import type { Finding } from "@/lib/business-check";
import { lawPageHref, openLaw } from "@/lib/law";

export function BusinessCheck({
  findings,
  onSelect,
  onClose,
}: {
  findings: Finding[];
  onSelect: (finding: Finding) => void;
  onClose: () => void;
}) {
  return (
    <section aria-label="Резултат од проверката" className="mx-auto mb-4 w-full max-w-[820px] rounded-2xl border border-border bg-card p-4 text-sm shadow-sm print:hidden">
      <div className="flex items-center gap-2">
        {findings.length ? <CircleAlert className="h-4 w-4 text-amber-600" /> : <CircleCheck className="h-4 w-4 text-success" />}
        <h2 className="flex-1 font-semibold">
          {findings.length ? `Пронајдени ставки: ${findings.length}` : "Не се најдени грешки во проверените полиња."}
        </h2>
        <button type="button" aria-label="Затвори ја проверката" onClick={onClose} className="cursor-pointer text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>
      {findings.length > 0 && (
        <ul className="mt-2 max-h-72 divide-y divide-border overflow-y-auto">
          {findings.map((f, i) => (
            <li key={i} className="flex items-start gap-3 py-1.5">
              <button type="button" onClick={() => onSelect(f)} className="min-w-0 flex-1 cursor-pointer text-left hover:text-primary">
                <span className="block text-xs text-muted-foreground">{f.docLabel} · {f.fieldLabel}</span>
                <span>{f.message}</span>
              </button>
              {f.article && (
                <a
                  href={lawPageHref(f.article.page, "")}
                  onClick={(event) => openLaw(event, { page: f.article!.page })}
                  className="shrink-0 rounded-full border border-primary/40 px-2 py-0.5 text-xs font-semibold text-primary"
                >
                  ЗТД чл. {f.article.number}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
