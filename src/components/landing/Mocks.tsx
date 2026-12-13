/** Static illustrations of the real screens, drawn in code so they stay sharp at any size. */
import { Download, ExternalLink, Sparkles } from "lucide-react";

export function AnswerMock() {
  return (
    <figure className="rounded-3xl border border-border bg-background p-4 shadow-[0_20px_50px_-24px_rgb(15,23,42,0.25)] sm:p-6">
      <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm text-primary-foreground">
        До кога треба да го пријавам бебето?
      </p>
      <div className="mt-4 rounded-2xl rounded-bl-md border border-border bg-card p-4">
        <p className="text-sm leading-relaxed">
          Раѓањето и личното име се пријавуваат во рок од <strong>30 дена</strong> од раѓањето.
          Уписот е можен најдоцна до <strong>45 дена</strong>, а потоа е потребно решение.
          <sup className="ml-0.5 font-semibold text-primary">[1]</sup>
        </p>
        <a
          href="https://uslugi.gov.mk/service/zapishuvanje-vo-matichna-kniga-na-rodeni-1675"
          target="_blank"
          rel="noreferrer"
          className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-interaction p-3 text-xs transition-colors hover:border-primary/40"
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-primary font-semibold text-primary-foreground">
            1
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Запишување во матична книга на родени</span>
            <span className="block text-muted-foreground">uslugi.gov.mk</span>
          </span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-primary" />
        </a>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted-foreground">
        Пример одговор
      </figcaption>
    </figure>
  );
}

function PaperLines({ widths }: { widths: string[] }) {
  return (
    <div className="space-y-2">
      {widths.map((width, index) => (
        <div key={index} className={`h-2 rounded-full bg-muted ${width}`} />
      ))}
    </div>
  );
}

export function StudioMock() {
  return (
    <figure>
      <div
        aria-hidden="true"
        className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_30px_70px_-30px_rgb(15,23,42,0.3)]"
      >
        <div className="flex items-center gap-1.5 border-b border-border bg-muted/60 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-border" />
          <span className="h-2.5 w-2.5 rounded-full bg-border" />
          <span className="h-2.5 w-2.5 rounded-full bg-border" />
          <span className="ml-3 text-xs text-muted-foreground">Студио за документи</span>
        </div>

        <div className="flex justify-center gap-2.5 px-4 pt-5">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className={`h-14 w-11 rounded-md border bg-card p-1.5 ${
                index === 0 ? "border-2 border-primary shadow-sm" : "border-border opacity-70"
              }`}
            >
              <div className="h-1 w-full rounded-full bg-primary" />
              <div className="mt-1.5 space-y-1">
                <div className="h-0.5 w-full bg-border" />
                <div className="h-0.5 w-4/5 bg-border" />
                <div className="h-0.5 w-full bg-border" />
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-4 p-4 sm:p-6 md:grid-cols-[1fr_240px]">
          <div className="rounded-xl border border-border bg-background p-5 sm:p-7">
            <div className="mx-auto h-3 w-40 rounded-full bg-foreground/80" />
            <div className="mt-6 space-y-5">
              <PaperLines widths={["w-full", "w-11/12"]} />
              <div className="grid grid-cols-2 gap-3">
                {["Александар Гапковски", "Партизански одреди 42", "Карпош", "Скопје"].map((value) => (
                  <div
                    key={value}
                    className="truncate border-b border-primary/40 bg-interaction px-2 py-1 text-xs font-medium"
                  >
                    {value}
                  </div>
                ))}
              </div>
              <PaperLines widths={["w-full", "w-10/12", "w-7/12"]} />
              <p className="w-fit rounded bg-primary/20 px-1.5 py-0.5 text-xs font-medium">
                Седиште на субјектот
              </p>
              <PaperLines widths={["w-full", "w-9/12"]} />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-border p-4 text-xs">
              <p className="flex items-center gap-1.5 font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" /> Прашај CivicAI
              </p>
              <p className="mt-2 rounded-lg bg-muted p-2 text-muted-foreground">
                „Седиште на субјектот“
              </p>
              <p className="mt-2 leading-relaxed">
                Објаснување на полето, со законски основ и што да внесеш.
              </p>
            </div>
            <span className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border px-3 py-2.5 text-xs font-semibold md:mt-auto">
              <Download className="h-3.5 w-3.5" /> Експортирај PDF
            </span>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted-foreground">
        Илустрација: означи дел од документот и прашај за него, па преземи го како PDF.
      </figcaption>
    </figure>
  );
}
