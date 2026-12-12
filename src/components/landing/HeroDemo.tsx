import { useEffect, useState } from "react";
import { Check, Sparkles } from "lucide-react";

// Demo profile data for the illustration (same person and address as DEMO_CITIZEN_PROFILE).
const FIELDS = [
  { label: "Име и презиме", value: "Александар Гапковски" },
  { label: "Адреса на живеење", value: "Бул. Партизански одреди бр. 42" },
  { label: "Општина", value: "Карпош" },
  { label: "Телефон", value: "070 000 000" },
];

const TICK_MS = 650;
const PRESS_TICK = 3;
const LAST_TICK = PRESS_TICK + FIELDS.length + 4;

/** A looping miniature of the document studio: grey suggestions turn into filled fields. */
export function HeroDemo() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    // People who ask for less motion see the finished document, with no loop.
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setTick(LAST_TICK);
      return;
    }
    const timer = setInterval(() => setTick((t) => (t >= LAST_TICK ? 0 : t + 1)), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const filled = Math.max(0, Math.min(tick - PRESS_TICK, FIELDS.length));
  const done = filled === FIELDS.length;

  return (
    <figure className="relative mx-auto w-full max-w-md">
      <div aria-hidden="true" className="relative">
        <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-3 rounded-2xl border border-border bg-accent/70" />
        <div className="absolute inset-0 -translate-x-2 translate-y-1 -rotate-2 rounded-2xl border border-border bg-card shadow-sm" />

        <div className="relative rounded-2xl border border-border bg-card p-6 shadow-[0_30px_60px_-20px_rgb(15,23,42,0.25)] sm:p-7">
          <div className="flex items-center justify-between border-b-2 border-primary pb-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Пример документ
              </p>
              <p className="mt-0.5 font-serif text-lg font-bold tracking-[0.2em]">БАРАЊЕ</p>
            </div>
            <span className="h-10 w-10 rounded-lg border-2 border-dashed border-border" />
          </div>

          <div className="mt-5 space-y-3.5">
            {FIELDS.map((field, index) => {
              const isFilled = index < filled;
              return (
                <div key={field.label}>
                  <p className="text-[11px] text-muted-foreground">{field.label}</p>
                  <div
                    className={`mt-1 flex h-8 items-center justify-between rounded-md border-b px-2 text-sm transition-colors duration-500 ${
                      isFilled
                        ? "border-primary/50 bg-interaction font-medium text-foreground"
                        : "border-border text-muted-foreground/45"
                    }`}
                  >
                    <span>{field.value}</span>
                    {isFilled && <Check className="h-3.5 w-3.5 animate-in zoom-in text-success" />}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex justify-end">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold shadow-md transition-all duration-200 ${
                done ? "bg-success text-white" : "bg-primary text-primary-foreground"
              } ${tick === PRESS_TICK ? "scale-95 ring-4 ring-primary/25" : ""}`}
            >
              {done ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Пополнето, провери
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> Пополни 4 полиња
                </>
              )}
            </span>
          </div>
        </div>
      </div>
      <figcaption className="sr-only">
        Илустрација: предлозите од профилот со еден клик се внесуваат во полињата на документот.
      </figcaption>
    </figure>
  );
}
