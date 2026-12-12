import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowLeft, Check, CheckCircle2, ChevronLeft, ChevronRight, Download, Landmark, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DocumentAssistant } from "@/components/DocumentAssistant";
import { ProfileMenu } from "@/components/ProfileMenu";
import { NewbornStartPicker } from "@/components/NewbornStartPicker";
import { NEWBORN_THEME_COLORS, OfficialNewbornFormPaper } from "@/components/OfficialNewbornForms";
import { NewbornPlanPanel } from "@/components/NewbornPlanPanel";
import { getDocumentDeadline, parseBirthDate, startOfTodayUtc } from "@/lib/newborn-plan";
import { useCitizenProfile } from "@/lib/citizen-profile";
import {
  DEFAULT_NEWBORN_CONFIG,
  buildNewbornPreviewValues,
  compileRequiredNewbornDocuments,
  getDefaultNewbornCheckboxes,
  getNewbornDocumentStats,
  orderForNewbornChoice,
  unionForNewbornChoice,
  updateNewbornChoice,
  type NewbornCompilationConfig,
  type NewbornDocumentId,
  type NewbornDocumentSpec,
  type NewbornFieldKey,
  type NewbornValues,
} from "@/lib/newborn-documents";

/** Guide Book icon with circled 'i' (same as the business studio). */
function GuideBookIcon() {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-7 w-7">
      <path d="M15 9h31v38H15a5 5 0 0 0-5 5V14a5 5 0 0 1 5-5Z" stroke="currentColor" strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M10 52a5 5 0 0 0 5 5h31V47H15a5 5 0 0 0-5 5Z" stroke="currentColor" strokeWidth="3.6" strokeLinejoin="round" />
      <line x1="17" y1="52" x2="46" y2="52" stroke="currentColor" strokeWidth="2.8" />
      <circle cx="30" cy="27" r="10.5" stroke="#22c1c3" strokeWidth="3.5" />
      <circle cx="30" cy="22.3" r="1.7" fill="#22c1c3" />
      <path d="M30 26.5v6" stroke="#22c1c3" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

/** Miniature A4 sketch with a short name, above the sheet. */
function HeaderMiniDocSketch({
  doc,
  index,
  isActive,
  isComplete,
  onSelect,
}: {
  doc: NewbornDocumentSpec;
  index: number;
  isActive: boolean;
  isComplete: boolean;
  onSelect: () => void;
}) {
  const color = NEWBORN_THEME_COLORS[doc.theme];
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isActive}
      aria-label={`Отвори лист ${index + 1}: ${doc.codeBadge} — ${doc.shortTitle}`}
      className="group flex w-16 cursor-pointer select-none flex-col items-center gap-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        className={`relative flex h-[50px] w-[38px] shrink-0 flex-col overflow-hidden rounded-[6px] border bg-[#fffdf9] p-1 text-left transition-all duration-150 ${
        isActive
          ? "-translate-y-0.5 border-2 border-primary ring-2 ring-primary/25 shadow-sm"
          : "border-[#cfc8ba] opacity-80 group-hover:border-primary/50 group-hover:opacity-100"
      }`}
    >
      <div className="flex items-center justify-between gap-0.5">
        <span className="h-1.5 w-2.5 rounded-[1px]" style={{ backgroundColor: color }} />
        <span className="h-1.5 w-3 rounded-[1px] border" style={{ borderColor: color }} />
      </div>
      <div className="mt-0.5 h-[1.5px] w-full" style={{ backgroundColor: color }} />
      <div className="mt-1 space-y-[2px]">
        <div className="h-2 w-full rounded-[1px] border border-stone-400" />
        <div className="grid grid-cols-4 gap-[1px]">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-1 border border-stone-400" />
          ))}
        </div>
        <div className="h-2 w-full rounded-[1px] border border-stone-400" />
      </div>
      {isComplete && (
        <span className="absolute bottom-0.5 right-0.5 grid h-3 w-3 place-items-center rounded-full bg-emerald-600 text-white">
          <Check className="h-2 w-2 stroke-[3.5]" />
        </span>
      )}
      </span>
      <span
        className={`text-center text-[10px] leading-tight ${
          isActive ? "font-bold text-primary" : "font-medium text-muted-foreground group-hover:text-foreground"
        }`}
      >
        {doc.thumbnailLabel}
      </span>
    </button>
  );
}

export function NewbornDocumentStudio({
  active = true,
  skipStartPicker = false,
  onClose,
}: {
  active?: boolean | undefined;
  skipStartPicker?: boolean | undefined;
  onClose: () => void;
}) {
  const { profile: savedProfile } = useCitizenProfile();

  const [config, setConfig] = useState<NewbornCompilationConfig>(DEFAULT_NEWBORN_CONFIG);
  const [stage, setStage] = useState<"picker" | "compiling" | "studio">(skipStartPicker ? "compiling" : "picker");
  const [compileTickCount, setCompileTickCount] = useState(1);

  // Parent AND child values live only here, in React memory (Zero-PII: never saved or sent).
  const [docValues, setDocValues] = useState<NewbornValues>({});
  const [checkboxValues, setCheckboxValues] = useState<Record<string, boolean>>(() =>
    getDefaultNewbornCheckboxes(DEFAULT_NEWBORN_CONFIG),
  );
  const [dismissedPreviewDocs, setDismissedPreviewDocs] = useState<Set<NewbornDocumentId>>(new Set());
  const [activeDocId, setActiveDocId] = useState<NewbornDocumentId>("uvmk-upis");
  const [isPrinting, setIsPrinting] = useState(false);
  const [printScope, setPrintScope] = useState<"all" | "current">("all");
  const [recentlyFilledKeys, setRecentlyFilledKeys] = useState<Set<NewbornFieldKey>>(new Set());
  const paperRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const cascadeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const compiledDocs = useMemo(() => compileRequiredNewbornDocuments(config), [config]);
  const activeIndex = Math.max(0, compiledDocs.findIndex((d) => d.id === activeDocId));
  const activeDoc = compiledDocs[activeIndex] ?? compiledDocs[0]!;

  // Union-dependent checkboxes follow the picker (and the in-document union switch).
  useEffect(() => {
    setCheckboxValues((prev) => {
      const defaults = getDefaultNewbornCheckboxes(config);
      const unionKeys = [
        "uvmk-union-marital",
        "uvmk-union-extramarital",
        "uvmk-att-marriage",
        "uvmk-att-parents-birth",
        "uvmk-att-paternity",
      ];
      return { ...prev, ...Object.fromEntries(unionKeys.map((key) => [key, defaults[key] ?? false])) };
    });
  }, [config.union]);

  useEffect(() => {
    setCheckboxValues((prev) => ({
      ...prev,
      "csr-order-first": config.birthOrder === "first",
      "csr-order-second": config.birthOrder === "second",
    }));
  }, [config.birthOrder]);

  const basePreviewValues = useMemo(() => buildNewbornPreviewValues(savedProfile), [savedProfile]);
  const activePreviewValues = useMemo<NewbornValues>(
    () => (dismissedPreviewDocs.has(activeDoc.id) ? {} : basePreviewValues),
    [activeDoc.id, basePreviewValues, dismissedPreviewDocs],
  );

  useEffect(() => {
    if (!active || stage !== "compiling") return;
    setCompileTickCount(1);
    const tickTimer = setInterval(() => setCompileTickCount((c) => Math.min(c + 1, compiledDocs.length)), 220);
    const finishTimer = setTimeout(() => setStage("studio"), 1100);
    return () => {
      clearInterval(tickTimer);
      clearTimeout(finishTimer);
    };
  }, [active, stage, compiledDocs.length]);

  useEffect(() => {
    const onBeforePrint = () => setIsPrinting(true);
    const onAfterPrint = () => setIsPrinting(false);
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
      for (const t of cascadeTimersRef.current) clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    const btn = stripRef.current?.children[activeIndex] as HTMLElement | undefined;
    if (btn && typeof btn.scrollIntoView === "function") {
      btn.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    }
  }, [activeIndex]);

  const activeStats = useMemo(
    () => getNewbornDocumentStats(activeDoc, docValues, activePreviewValues),
    [activeDoc, docValues, activePreviewValues],
  );

  const perDocStats = useMemo(() => {
    const map = new Map<NewbornDocumentId, ReturnType<typeof getNewbornDocumentStats>>();
    for (const d of compiledDocs) {
      map.set(d.id, getNewbornDocumentStats(d, docValues, dismissedPreviewDocs.has(d.id) ? {} : basePreviewValues));
    }
    return map;
  }, [compiledDocs, docValues, basePreviewValues, dismissedPreviewDocs]);

  const birthDate = parseBirthDate(docValues.childBirthDate);
  const activeDeadline = getDocumentDeadline(activeDoc.id, birthDate, startOfTodayUtc());

  const nowDateStr = useMemo(() => {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.${now.getFullYear()}`;
  }, []);

  function handleFieldChange(key: NewbornFieldKey, value: string) {
    setDocValues((prev) => {
      const next: NewbornValues = { ...prev, [key]: value };
      if (key === "firstName" || key === "lastName") {
        const combined = `${key === "firstName" ? value : (prev.firstName ?? "")} ${key === "lastName" ? value : (prev.lastName ?? "")}`.trim();
        if (combined) next.fullName = combined;
      }
      return next;
    });
  }

  function handleCheckboxChange(key: string, next: boolean) {
    setCheckboxValues((prev) => updateNewbornChoice(prev, key, next));
    const union = unionForNewbornChoice(key);
    if (union) setConfig((prev) => ({ ...prev, union }));
    const birthOrder = orderForNewbornChoice(key);
    if (birthOrder) setConfig((prev) => ({ ...prev, birthOrder }));
  }

  function fillActiveDocumentRecommendations() {
    const keys = activeStats.previewableKeys;
    if (keys.length === 0) return;
    for (const t of cascadeTimersRef.current) clearTimeout(t);
    cascadeTimersRef.current = [];
    keys.forEach((key, idx) => {
      const timer = setTimeout(() => {
        const val = (activePreviewValues[key] ?? "").trim();
        if (!val) return;
        setDocValues((prev) => ({ ...prev, [key]: val }));
        setRecentlyFilledKeys((prev) => new Set(prev).add(key));
        const clear = setTimeout(() => {
          setRecentlyFilledKeys((prev) => {
            const next = new Set(prev);
            next.delete(key);
            return next;
          });
        }, 650);
        cascadeTimersRef.current.push(clear);
      }, idx * 28);
      cascadeTimersRef.current.push(timer);
    });
  }

  function clearActiveDocumentRecommendations() {
    setDismissedPreviewDocs((prev) => new Set(prev).add(activeDoc.id));
  }

  function goToIndex(index: number) {
    const target = compiledDocs[index];
    if (target) setActiveDocId(target.id);
  }

  function exportPdf(scope: "all" | "current") {
    flushSync(() => {
      setPrintScope(scope);
      setIsPrinting(true);
    });
    window.print();
  }

  if (!active) return null;

  if (stage === "picker") {
    return (
      <NewbornStartPicker
        config={config}
        onChange={setConfig}
        onBack={onClose}
        onStartCompile={() => {
          setActiveDocId("uvmk-upis");
          setDismissedPreviewDocs(new Set());
          setStage("compiling");
        }}
      />
    );
  }

  const paperProps = {
    config,
    checkboxValues,
    onCheckboxChange: handleCheckboxChange,
    dateStr: nowDateStr,
  };

  return (
    <main className="life-event-workspace min-h-screen bg-background pb-10">
      <div className="workspace-controls">
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-xs">
          <div className="flex w-full items-center justify-between gap-4 px-5 py-2.5 sm:px-8">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2.5 text-foreground hover:opacity-80"
            >
              <Landmark className="h-6 w-6 text-primary" />
              <span className="font-serif text-xl font-bold">CivicAI</span>
            </button>
            <div className="flex shrink-0 items-center gap-3.5">
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Водич за листовите"
                    title="Водич за листовите"
                    className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl text-foreground transition-transform hover:scale-105 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <GuideBookIcon />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 space-y-2.5 rounded-xl p-4 text-xs">
                  <p className="font-serif text-sm font-bold">Како функционира студиото</p>
                  <p className="text-muted-foreground">
                    <strong>Директен внес:</strong> Кликнете на кое било поле во листот и пишувајте директно.
                  </p>
                  <p className="text-muted-foreground">
                    <strong>ВИ пополнување:</strong> Сивите полиња се предлози од вашиот профил (само за родителот).
                    Податоците за детето никогаш не се зачувуваат.
                  </p>
                  <p className="text-muted-foreground">
                    <strong>Прашај CivicAI:</strong> Селектирајте текст во листот за објаснување со законски основ.
                  </p>
                  <div className="border-t border-border pt-2">
                    <button
                      type="button"
                      onClick={() => setStage("picker")}
                      className="cursor-pointer font-semibold text-primary underline"
                    >
                      Промени ги одговорите (дете по ред, заедница, породилно, пасош) →
                    </button>
                  </div>
                </PopoverContent>
              </Popover>
              <ProfileMenu />
            </div>
          </div>
        </header>

        {stage === "compiling" ? (
          <div className="mx-auto max-w-2xl px-4 pt-14">
            <section
              aria-live="polite"
              className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-14 text-center shadow-sm"
            >
              <div className="relative mb-6 flex h-24 w-44 items-center justify-center">
                <div className="absolute h-20 w-14 -translate-x-8 -rotate-12 rounded-md border border-[#1e3a5f]/50 bg-[#fffdf9] p-1.5 shadow-sm">
                  <div className="h-1.5 w-full bg-[#1e3a5f]" />
                </div>
                <div className="absolute h-20 w-14 translate-x-8 rotate-12 rounded-md border border-[#7e22ce]/50 bg-[#fffdf9] p-1.5 shadow-sm">
                  <div className="h-1.5 w-full bg-[#7e22ce]" />
                </div>
                <div className="relative z-10 flex h-22 w-16 flex-col justify-between rounded-md border-2 border-primary bg-[#fffdf9] p-2 shadow-md">
                  <div className="h-1.5 w-full bg-primary" />
                  <Layers className="mx-auto h-6 w-6 animate-pulse text-primary" />
                  <div className="h-1 w-full rounded bg-accent" />
                </div>
              </div>
              <h2 className="font-serif text-xl font-bold sm:text-2xl">Се составуваат подготвителните листови…</h2>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {compiledDocs.map((doc, idx) => {
                  const ready = idx < compileTickCount;
                  return (
                    <span
                      key={doc.id}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                        ready ? "border-success/40 bg-success/10 text-success" : "border-border bg-muted/40 text-muted-foreground"
                      }`}
                    >
                      {ready && <CheckCircle2 className="h-3.5 w-3.5" />}
                      <span>{doc.codeBadge}</span>
                    </span>
                  );
                })}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setStage("studio")}
                className="mt-5 text-xs text-muted-foreground"
              >
                Отвори веднаш →
              </Button>
            </section>
          </div>
        ) : (
          <div className="w-full px-4 pt-3 sm:px-8">
            <div className="relative flex flex-wrap items-center justify-center gap-3 pb-3">
              <div className="left-0 sm:absolute">
                <Button variant="ghost" size="sm" onClick={() => setStage("picker")} className="-ml-2 rounded-xl">
                  <ArrowLeft className="h-4 w-4" /> Назад
                </Button>
              </div>
              <div className="right-0 sm:absolute">
                <NewbornPlanPanel
                  config={config}
                  compiledDocs={compiledDocs}
                  birthDateValue={docValues.childBirthDate ?? ""}
                  onBirthDateChange={(value) => handleFieldChange("childBirthDate", value)}
                  onOpenDocument={(doc) => setActiveDocId(doc.id)}
                />
              </div>
              <div
                ref={stripRef}
                role="tablist"
                aria-label="Подготвителни листови"
                className="flex flex-wrap items-center justify-center gap-2.5 overflow-visible px-3 py-1.5"
              >
                {compiledDocs.map((doc, idx) => {
                  const st = perDocStats.get(doc.id);
                  return (
                    <HeaderMiniDocSketch
                      key={doc.id}
                      doc={doc}
                      index={idx}
                      isActive={doc.id === activeDoc.id}
                      isComplete={Boolean(st && st.totalCount > 0 && st.filledCount === st.totalCount)}
                      onSelect={() => setActiveDocId(doc.id)}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col items-start gap-6 lg:flex-row lg:justify-between">
              <div className="hidden xl:block xl:w-[140px] xl:shrink-0" aria-hidden="true" />
              <div className="mx-auto w-full min-w-0 max-w-[920px] flex-1">
                <div className="relative flex items-center justify-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => goToIndex(activeIndex - 1)}
                    disabled={activeIndex === 0}
                    aria-label="Претходен лист"
                    className="sticky top-1/2 z-10 grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-border bg-card text-foreground shadow-sm transition-all hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  <div className="min-w-0 max-w-[820px] flex-1">
                    <div ref={paperRef} className="relative">
                      <OfficialNewbornFormPaper
                        {...paperProps}
                        doc={activeDoc}
                        values={docValues}
                        previewValues={activePreviewValues}
                        recentlyFilledKeys={recentlyFilledKeys}
                        onFieldChange={handleFieldChange}
                        personalDeadline={activeDeadline}
                      />
                      {activeStats.ghostPreviewCount > 0 && (
                        <div className="pointer-events-auto absolute bottom-3 right-4 z-10 print:hidden">
                          <div className="inline-flex overflow-hidden rounded-full shadow-md ring-2 ring-[#fffdf9]">
                            <button
                              type="button"
                              onClick={fillActiveDocumentRecommendations}
                              className="inline-flex cursor-pointer items-center gap-1.5 bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                            >
                              <span>
                                Пополни {activeStats.ghostPreviewCount}{" "}
                                {activeStats.ghostPreviewCount === 1 ? "поле" : "полиња"} ✨
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={clearActiveDocumentRecommendations}
                              className="inline-flex cursor-pointer items-center border-l border-white/25 bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                            >
                              <span>Избриши препораки</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex justify-end">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="rounded-xl">
                            <Download className="h-4 w-4" /> Експортирај
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent align="end" className="w-80 space-y-2">
                          <p className="text-xs text-muted-foreground">
                            Во прозорецот за печатење изберете „Зачувај како PDF“.
                          </p>
                          <Button variant="ghost" className="w-full justify-start text-xs" onClick={() => exportPdf("all")}>
                            Преземи ги сите листови (PDF)
                          </Button>
                          <Button variant="ghost" className="w-full justify-start text-xs" onClick={() => exportPdf("current")}>
                            Преземи го само овој лист (PDF)
                          </Button>
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>

                  <div className="sticky top-1/2 z-10 flex shrink-0 flex-col items-center gap-3">
                    <span
                      aria-label={`Лист ${activeIndex + 1} од ${compiledDocs.length}`}
                      className="rounded-full border border-border bg-card px-2.5 py-1 font-mono text-xs font-bold text-foreground shadow-2xs"
                    >
                      {activeIndex + 1}/{compiledDocs.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => goToIndex(activeIndex + 1)}
                      disabled={activeIndex === compiledDocs.length - 1}
                      aria-label="Следен лист"
                      className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-border bg-card text-foreground shadow-sm transition-all hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>

              <DocumentAssistant title={activeDoc.officialTitle} paperRef={paperRef} />
            </div>
          </div>
        )}
      </div>

      {isPrinting && (
        <section className="form-previews hidden print:block" aria-hidden="true">
          <div>
            {(printScope === "current" ? [activeDoc] : compiledDocs).map((doc) => (
              <OfficialNewbornFormPaper
                key={doc.id}
                {...paperProps}
                doc={doc}
                values={docValues}
                previewValues={{}}
                recentlyFilledKeys={new Set()}
                onFieldChange={() => {}}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
