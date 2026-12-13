import { useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import {
  Loader2,
  PanelRightClose,
  PanelRightOpen,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { askDocumentAI } from "@/lib/civic-ai.functions";
import { sanitizeCitizenText } from "@/lib/privacy";
import { lawPageHref, openLaw } from "@/lib/law";
import type { PageContext } from "@/lib/law-citation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceMicButton } from "@/components/DirectMediaControls";
import { TtsSpeakButton } from "@/components/MultimodalControls";

function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedAnswerText({ text }: { text: string }) {
  const lines = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim());

  const blocks: ReactNode[] = [];
  let bulletItems: string[] = [];
  let orderedItems: string[] = [];

  function flushLists(keyPrefix: number) {
    if (bulletItems.length > 0) {
      blocks.push(
        <ul
          key={`ul-${keyPrefix}`}
          className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-foreground/90"
        >
          {bulletItems.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ul>,
      );
      bulletItems = [];
    }
    if (orderedItems.length > 0) {
      blocks.push(
        <ol
          key={`ol-${keyPrefix}`}
          className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-foreground/90"
        >
          {orderedItems.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ol>,
      );
      orderedItems = [];
    }
  }

  lines.forEach((line, idx) => {
    if (!line) {
      flushLists(idx);
      return;
    }
    const bulletMatch = /^[-•*]\s+(.*)$/.exec(line);
    if (bulletMatch?.[1]) {
      if (orderedItems.length > 0) flushLists(idx);
      bulletItems.push(bulletMatch[1]);
      return;
    }
    const orderedMatch = /^\d+[.)]\s+(.*)$/.exec(line);
    if (orderedMatch?.[1]) {
      if (bulletItems.length > 0) flushLists(idx);
      orderedItems.push(orderedMatch[1]);
      return;
    }

    flushLists(idx);
    blocks.push(
      <p key={`p-${idx}`} className="text-xs leading-relaxed text-foreground/90">
        {renderInlineBold(line)}
      </p>,
    );
  });

  flushLists(lines.length);
  return <div className="space-y-2">{blocks}</div>;
}

export function DocumentAssistant({
  title,
  paperRef,
  interview,
}: {
  title: string;
  paperRef: React.RefObject<HTMLDivElement | null>;
  interview?: ReactNode;
}) {
  const ask = useServerFn(askDocumentAI);
  const mutation = useMutation({
    mutationFn: (input: Parameters<typeof ask>[0]) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      return Promise.race([
        ask(input),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("timeout")), 21_000);
        }),
      ]).finally(() => clearTimeout(timer));
    },
  });
  const [context, setContext] = useState<PageContext | undefined>();
  const [question, setQuestion] = useState("");
  const [quote, setQuote] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [shrunk, setShrunk] = useState(false);
  const [selection, setSelection] = useState<{ text: string; x: number; y: number; page?: number | undefined } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function updateSelection() {
      const selected = window.getSelection();
      if (
        !selected?.rangeCount ||
        selected.isCollapsed ||
        !paperRef.current?.contains(selected.anchorNode) ||
        !paperRef.current.contains(selected.focusNode)
      ) {
        setSelection(null);
        return;
      }
      const rect = selected.getRangeAt(0).getBoundingClientRect();
      const anchor = selected.anchorNode;
      const element = anchor instanceof Element ? anchor : anchor?.parentElement;
      const page = Number(element?.closest<HTMLElement>("[data-page]")?.dataset["page"]) || undefined;
      setSelection({
        page,
        text: sanitizeCitizenText(selected.toString()).slice(0, 1500),
        x: Math.max(12, Math.min(rect.left, window.innerWidth - 160)),
        y: Math.max(12, rect.top - 42),
      });
    }
    document.addEventListener("selectionchange", updateSelection);
    window.addEventListener("scroll", updateSelection, true);
    return () => {
      document.removeEventListener("selectionchange", updateSelection);
      window.removeEventListener("scroll", updateSelection, true);
    };
  }, [paperRef]);

  useEffect(() => {
    setQuote("");
    setSelection(null);
    mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title]);

  const selectionPopup = selection ? (
    <Button
      type="button"
      size="sm"
      className="fixed z-[70] h-8 rounded-full px-3 text-xs shadow-md"
      style={{ left: selection.x, top: selection.y }}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => {
        setQuote(selection.text);
        setContext(undefined);
        const page = selection.page;
        if (page) {
          // Send the selected page and the next one along with the question.
          const texts = [page, page + 1].map((n) =>
            (paperRef.current?.querySelector(`[data-page="${n}"] .textLayer`)?.textContent ?? "").slice(0, 12000),
          );
          setContext({ page, texts });
        }
        setSelection(null);
        setShrunk(false);
        window.getSelection()?.removeAllRanges();
        setTimeout(() => inputRef.current?.focus(), 0);
      }}
    >
      ✨ Прашај го CivicAI
    </Button>
  ) : null;

  if (shrunk) {
    return (
      <>
        {selectionPopup}
        <aside className="sticky top-20 flex shrink-0 flex-col items-center">
          <button
            type="button"
            onClick={() => setShrunk(false)}
            aria-label="Отвори CivicAI панел"
            title="Отвори CivicAI панел"
            className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-border bg-card px-2.5 py-3.5 text-foreground shadow-sm transition-colors hover:border-primary/50 hover:text-primary"
          >
            <PanelRightOpen className="h-4 w-4" />
            <Sparkles className="h-4 w-4 text-primary" />
          </button>
        </aside>
      </>
    );
  }

  return (
    <>
      {selectionPopup}
      <aside
        aria-label="CivicAI асистент за документот"
        className="flex w-full shrink-0 flex-col rounded-3xl border border-border bg-card shadow-sm lg:sticky lg:top-20 lg:h-[calc(100vh-7.5rem)] lg:w-[320px] xl:w-[355px]"
      >
        {/* Panel Header with Shrink button */}
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="font-serif text-sm font-bold">CivicAI Асистент</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-lg"
            aria-label="Собери CivicAI панел"
            title="Собери панел"
            onClick={() => setShrunk(true)}
          >
            <PanelRightClose className="h-4 w-4" />
          </Button>
        </div>

        {/* Scrollable Answer Area */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {interview}

          {!interview && !mutation.data && !mutation.isPending && !mutation.error && (
            <div className="space-y-2 rounded-2xl border border-dashed border-border bg-muted/30 p-3.5 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Прашајте за овој документ</p>
              <p>
                Селектирајте кое било поле или текст во документот и кликнете{" "}
                <strong className="text-foreground">✨ Прашај го CivicAI</strong>, или напишете прашање подолу.
              </p>
            </div>
          )}

          {mutation.isPending && (
            <div className="flex items-center gap-2 rounded-2xl border border-border bg-muted/40 p-3.5 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>Го анализирам документот…</span>
            </div>
          )}

          {mutation.error && (
            <div role="alert" className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <p>Одговорот трае подолго од очекуваното.</p>
              <Button type="button" size="sm" variant="outline" onClick={() => mutation.variables && mutation.mutate(mutation.variables)}>
                Обиди се повторно
              </Button>
            </div>
          )}

          {mutation.data && (
            <section
              aria-label="Одговор за документот"
              className="rounded-2xl border border-primary/20 bg-background p-3.5 shadow-2xs"
            >
              <div className="mb-2 flex items-center justify-between gap-2 border-b border-border/70 pb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Одговор
                </span>
                <div className="flex items-center gap-1">
                  <TtsSpeakButton
                    text={[mutation.data.summary, mutation.data.explanation]
                      .filter(Boolean)
                      .join("\n")}
                  />
                  <button
                    type="button"
                    aria-label="Затвори одговор"
                    onClick={() => mutation.reset()}
                    className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <FormattedAnswerText text={mutation.data.summary} />

              {mutation.data.explanation && (
                <div className="mt-2 border-t border-border/60 pt-2">
                  <FormattedAnswerText text={mutation.data.explanation} />
                </div>
              )}

              {mutation.data.steps.length > 0 && (
                <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs">
                  {mutation.data.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              )}

              {mutation.data.law && (
                <a
                  className="mt-2.5 inline-block rounded-full border border-primary/40 bg-interaction px-3 py-1 text-[11px] font-semibold text-primary hover:border-primary"
                  href={lawPageHref(mutation.data.law.page, mutation.data.law.quote)}
                  onClick={(event) => openLaw(event, mutation.data.law!)}
                >
                  {mutation.data.law.label}
                </a>
              )}

              {mutation.data.sources.length > 0 && (
                <div className="mt-2.5 border-t border-border/60 pt-2">
                  {mutation.data.sources.map((source) => (
                    <a
                      key={source.number}
                      className="mt-1 block text-[11px] text-primary underline"
                      href={source.source_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      [{source.number}] {source.title} — {source.source_name}
                    </a>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Bottom Quoted Reference + Rounded Pill Prompt Input */}
        <div className="space-y-2 border-t border-border p-3">
          {quote && (
            <div className="flex items-start gap-2 rounded-xl border border-primary/25 bg-muted/60 px-2.5 py-2 text-[11px]">
              <span className="min-w-0 flex-1 break-words text-foreground/90">❝ {quote} ❞</span>
              <button
                type="button"
                aria-label="Отстрани цитат"
                onClick={() => setQuote("")}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {voiceError && (
            <p role="alert" className="px-1 text-[11px] text-destructive">
              {voiceError}
            </p>
          )}

          <form
            className="flex items-center gap-1 rounded-full border border-border bg-background px-1.5 py-1 shadow-2xs focus-within:border-primary/50"
            onSubmit={(e) => {
              e.preventDefault();
              const cleanQuestion = sanitizeCitizenText(question.trim());
              const cleanQuote = sanitizeCitizenText(quote.trim());
              if ((!cleanQuestion && !cleanQuote) || mutation.isPending) return;
              mutation.mutate({
                data: {
                  question:
                    cleanQuestion || "Објасни го овој извадок и што треба да внесам тука.",
                  title,
                  quote: cleanQuote,
                  ...(cleanQuote && context ? { context } : {}),
                },
              });
            }}
          >
            <VoiceMicButton
              compact
              disabled={mutation.isPending}
              onError={setVoiceError}
              onTextRecognized={(recognized) => {
                setQuestion((prev) => (prev.trim() ? `${prev.trim()} ${recognized}` : recognized));
                inputRef.current?.focus();
              }}
            />
            <Input
              ref={inputRef}
              aria-label="Прашање за документот"
              placeholder={quote ? "Притисни Испрати или додај прашање…" : "Прашај го CivicAI…"}
              maxLength={1000}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="h-8 border-0 bg-transparent px-2 text-xs shadow-none focus-visible:ring-0"
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Испрати"
              disabled={mutation.isPending || (!question.trim() && !quote.trim())}
              className="h-8 w-8 shrink-0 rounded-full"
            >
              {mutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </Button>
          </form>
        </div>
      </aside>
    </>
  );
}
