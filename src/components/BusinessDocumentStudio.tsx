import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DocumentAssistant } from "@/components/DocumentAssistant";
import { entityForDocumentChoice, updateDocumentChoice } from "@/lib/document-controls";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  HelpCircle,
  Landmark,
  Layers,
  Printer,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { BusinessEntityType } from "@/lib/business-wizard";
import {
  buildSectorPreviewProfile,
  useCitizenProfile,
  type BusinessSectorPresetId,
  type CitizenProfileData,
} from "@/lib/citizen-profile";
import {
  SECTOR_PRESETS,
  compileRequiredBusinessDocuments,
  formatEntitySuffix,
  getDefaultDocumentCheckboxes,
  getDocumentCompletionStats,
  type BusinessCompilationConfig,
  type OfficialDocumentId,
  type OfficialDocumentSpec,
} from "@/lib/business-documents";
import { OfficialBusinessFormPaper } from "@/components/OfficialBusinessForms";
import { BusinessStartPicker } from "@/components/BusinessStartPicker";
import { ProfileMenu } from "@/components/ProfileMenu";

/** Guide Book icon with circled 'i' (matching user's reference icon). */
function GuideBookIcon() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="h-7 w-7"
    >
      {/* Book cover & spine */}
      <path
        d="M15 9h31v38H15a5 5 0 0 0-5 5V14a5 5 0 0 1 5-5Z"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      {/* Bottom pages */}
      <path
        d="M10 52a5 5 0 0 0 5 5h31V47H15a5 5 0 0 0-5 5Z"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <line x1="17" y1="52" x2="46" y2="52" stroke="currentColor" strokeWidth="2.8" />
      {/* Circled 'i' in teal */}
      <circle cx="30" cy="27" r="10.5" stroke="#22c1c3" strokeWidth="3.5" />
      <circle cx="30" cy="22.3" r="1.7" fill="#22c1c3" />
      <path d="M30 26.5v6" stroke="#22c1c3" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Compact header miniature document sketch (~38x50px).
 * - Keeps the visual paper micro-sketch.
 * - NO text underneath, NO amber dot.
 * - Highlights active document and shows green checkmark dot when completed.
 */
function HeaderMiniDocSketch({
  doc,
  index,
  isActive,
  isComplete,
  onSelect,
}: {
  doc: OfficialDocumentSpec;
  index: number;
  isActive: boolean;
  isComplete: boolean;
  onSelect: () => void;
}) {
  const headerColor =
    doc.theme === "crm-crimson"
      ? "bg-[#991b1b]"
      : doc.theme === "ujp-charcoal"
        ? "bg-[#262626]"
        : doc.theme === "ujp-teal"
          ? "bg-[#2B8A82]"
          : doc.theme === "ahv-emerald"
            ? "bg-emerald-800"
            : "bg-stone-700";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isActive}
      aria-label={`Отвори документ ${index + 1}: ${doc.codeBadge} — ${doc.shortTitle}`}
      className={`group relative flex h-[50px] w-[38px] shrink-0 cursor-pointer select-none flex-col justify-between overflow-hidden rounded-[6px] border bg-[#fffdf9] p-1 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isActive
          ? "-translate-y-0.5 border-2 border-primary ring-2 ring-primary/25 shadow-sm"
          : "border-[#cfc8ba] opacity-80 hover:opacity-100 hover:border-primary/50"
      }`}
    >
      {/* Micro Sketch Lines */}
      <div className="w-full">
        <div className="flex items-center justify-between gap-0.5">
          <span className={`h-1.5 w-1.5 rounded-[1px] ${headerColor}`} />
          <span className={`h-1.5 w-3.5 rounded-[1px] ${headerColor}`} />
        </div>
        <div className={`mt-0.5 h-[1.5px] w-full ${headerColor}`} />

        {doc.theme === "ujp-charcoal" ? (
          <div className="mt-1 space-y-[2px]">
            {[0, 1, 2].map((r) => (
              <div key={r} className="grid grid-cols-[8px_1fr] gap-[2px]">
                <span className="h-1.5 rounded-[0.5px] bg-[#262626]" />
                <span className="h-1.5 rounded-[0.5px] border border-stone-300" />
              </div>
            ))}
          </div>
        ) : doc.theme === "legal-serif" ? (
          <div className="mt-1.5 flex flex-col items-center space-y-[2.5px]">
            <span className="h-1 w-4 rounded-full bg-stone-700" />
            <span className="h-[2px] w-6 rounded-full bg-stone-300" />
            <span className="h-[2px] w-5 rounded-full bg-stone-300" />
            <span className="h-[2px] w-6 rounded-full bg-stone-300" />
          </div>
        ) : doc.theme === "ujp-teal" ? (
          <div className="mt-1 space-y-[2px]">
            <div className="h-1.5 w-full bg-[#2B8A82]/85" />
            <div className="h-2 w-full border border-[#2B8A82]/40 bg-[#e6f4f2]" />
            <div className="h-1.5 w-full bg-[#2B8A82]/85" />
          </div>
        ) : (
          <div className="mt-1 space-y-[2px]">
            <div className="h-2 w-full rounded-[1px] border border-stone-400" />
            <div className="grid grid-cols-4 gap-[1px]">
              <span className="h-1 border border-stone-400" />
              <span className="h-1 border border-stone-400" />
              <span className="h-1 border border-stone-400" />
              <span className="h-1 border border-stone-400" />
            </div>
            <div className="h-2 w-full rounded-[1px] border border-stone-400" />
          </div>
        )}
      </div>

      {isComplete && (
        <span className="absolute bottom-0.5 right-0.5 grid h-3 w-3 place-items-center rounded-full bg-emerald-600 text-white">
          <Check className="h-2 w-2 stroke-[3.5]" />
        </span>
      )}
    </button>
  );
}

export function BusinessDocumentStudio({
  active = true,
  initialSector = "bakery-food",
  initialEntityType = "dooel",
  skipStartPicker = false,
  onClose,
}: {
  active?: boolean | undefined;
  initialSector?: BusinessSectorPresetId | undefined;
  initialEntityType?: BusinessEntityType | undefined;
  skipStartPicker?: boolean | undefined;
  onClose: () => void;
}) {
  const { user, profile: savedProfile, setProfileDialogOpen } = useCitizenProfile();

  const [config, setConfig] = useState<BusinessCompilationConfig>({
    entityType: initialEntityType,
    sector: initialSector,
    includeVat: false,
  });

  const [stage, setStage] = useState<"picker" | "compiling" | "studio">(
    skipStartPicker ? "compiling" : "picker",
  );
  const [compileTickCount, setCompileTickCount] = useState(1);

  const [docValues, setDocValues] = useState<Partial<CitizenProfileData>>({});
  const [checkboxValues, setCheckboxValues] = useState<Record<string, boolean>>(() =>
    getDefaultDocumentCheckboxes(initialEntityType),
  );
  // Per-document dismissed recommendations ("Избриши препораки")
  const [dismissedPreviewDocs, setDismissedPreviewDocs] = useState<Set<OfficialDocumentId>>(
    new Set(),
  );

  const [activeDocId, setActiveDocId] = useState<OfficialDocumentId>("obrazec-po");
  const [isPrinting, setIsPrinting] = useState(false);
  const [printScope, setPrintScope] = useState<"all" | "current">("all");
  const paperRef = useRef<HTMLDivElement>(null);
  const [recentlyFilledKeys, setRecentlyFilledKeys] = useState<Set<keyof CitizenProfileData>>(
    new Set(),
  );

  const cascadeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    isDown: boolean;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  }>({ isDown: false, startX: 0, scrollLeft: 0, moved: false });

  const compiledDocs = useMemo(() => compileRequiredBusinessDocuments(config), [config]);

  const activeIndex = useMemo(() => {
    const idx = compiledDocs.findIndex((d) => d.id === activeDocId);
    return idx >= 0 ? idx : 0;
  }, [compiledDocs, activeDocId]);

  const activeDoc = compiledDocs[activeIndex] ?? compiledDocs[0]!;
  const activeSectorPreset =
    SECTOR_PRESETS.find((s) => s.id === config.sector) ?? SECTOR_PRESETS[0]!;

  // Sync entity checkboxes when entityType changes in picker
  useEffect(() => {
    setCheckboxValues((prev) => {
      const defaults = getDefaultDocumentCheckboxes(config.entityType);
      return { ...prev, ...Object.fromEntries(Object.entries(defaults).filter(([key]) => key.startsWith("po-type-"))) };
    });
  }, [config.entityType]);

  // Build AI ghost preview values from saved citizen profile + sector defaults
  const basePreviewValues = useMemo<Partial<CitizenProfileData>>(() => {
    return buildSectorPreviewProfile(config.sector, savedProfile);
  }, [config.sector, savedProfile]);

  const activePreviewValues = useMemo<Partial<CitizenProfileData>>(() => {
    if (dismissedPreviewDocs.has(activeDoc.id)) {
      return {};
    }
    return basePreviewValues;
  }, [activeDoc.id, basePreviewValues, dismissedPreviewDocs]);

  // Run compiling animation
  useEffect(() => {
    if (!active || stage !== "compiling") return;

    setCompileTickCount(1);
    const tickTimer = setInterval(() => {
      setCompileTickCount((c) => Math.min(c + 1, compiledDocs.length));
    }, 220);

    const finishTimer = setTimeout(() => {
      setStage("studio");
    }, 1100);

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

  // Scroll active header thumbnail into view smoothly when navigating with < / > arrows
  useEffect(() => {
    const container = stripRef.current;
    if (!container) return;
    const btn = container.children[activeIndex] as HTMLElement | undefined;
    if (btn && typeof btn.scrollIntoView === "function") {
      btn.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    }
  }, [activeIndex]);

  const activeStats = useMemo(
    () => getDocumentCompletionStats(activeDoc, docValues, activePreviewValues),
    [activeDoc, docValues, activePreviewValues],
  );

  const perDocStats = useMemo(() => {
    const map = new Map<OfficialDocumentId, ReturnType<typeof getDocumentCompletionStats>>();
    for (const d of compiledDocs) {
      const pv = dismissedPreviewDocs.has(d.id) ? {} : basePreviewValues;
      map.set(d.id, getDocumentCompletionStats(d, docValues, pv));
    }
    return map;
  }, [compiledDocs, docValues, basePreviewValues, dismissedPreviewDocs]);

  const nowDateStr = useMemo(() => {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.${now.getFullYear()}`;
  }, []);

  function clearTimers() {
    for (const t of cascadeTimersRef.current) clearTimeout(t);
    cascadeTimersRef.current = [];
  }

  function handleFieldChange(key: keyof CitizenProfileData, value: string) {
    setDocValues((prev) => {
      const next: Partial<CitizenProfileData> = { ...prev, [key]: value };
      if (key === "firstName" || key === "lastName") {
        const fn = key === "firstName" ? value : (prev.firstName ?? "");
        const ln = key === "lastName" ? value : (prev.lastName ?? "");
        const combined = `${fn} ${ln}`.trim();
        if (combined) next.fullName = combined;
      }
      return next;
    });
  }

  function handleCheckboxChange(checkKey: string, nextVal: boolean) {
    setCheckboxValues((prev) => updateDocumentChoice(prev, checkKey, nextVal));
    const entity = entityForDocumentChoice(checkKey);
    if (entity) setConfig((prev) => ({ ...prev, entityType: entity }));
  }

  function fillActiveDocumentRecommendations() {
    const keysToFill = activeStats.previewableKeys;
    if (keysToFill.length === 0) return;

    clearTimers();
    keysToFill.forEach((key, idx) => {
      const timer = setTimeout(() => {
        const val = (activePreviewValues[key] ?? "").trim();
        if (!val) return;
        setDocValues((prev) => ({ ...prev, [key]: val }));
        setRecentlyFilledKeys((prev) => {
          const next = new Set(prev);
          next.add(key);
          return next;
        });

        const clearHighlight = setTimeout(() => {
          setRecentlyFilledKeys((prev) => {
            const next = new Set(prev);
            next.delete(key);
            return next;
          });
        }, 650);
        cascadeTimersRef.current.push(clearHighlight);
      }, idx * 28);
      cascadeTimersRef.current.push(timer);
    });
  }

  function clearActiveDocumentRecommendations() {
    setDismissedPreviewDocs((prev) => {
      const next = new Set(prev);
      next.add(activeDoc.id);
      return next;
    });
  }

  function goPrevDoc() {
    if (activeIndex > 0) {
      const target = compiledDocs[activeIndex - 1];
      if (target) setActiveDocId(target.id);
    }
  }

  function goNextDoc() {
    if (activeIndex < compiledDocs.length - 1) {
      const target = compiledDocs[activeIndex + 1];
      if (target) setActiveDocId(target.id);
    }
  }

  function exportPdf(scope: "all" | "current") {
    flushSync(() => { setPrintScope(scope); setIsPrinting(true); });
    window.print();
  }

  if (!active) return null;

  const entityShort = formatEntitySuffix(config.entityType);

  /* -------------------------------------------------------------------------
   * STAGE 1: START PICKER (Entity Type, Sector, Opt-In ДДВ-01)
   * ----------------------------------------------------------------------- */
  if (stage === "picker") {
    return (
      <BusinessStartPicker
        config={config}
        onChange={setConfig}
        onBack={onClose}
        onStartCompile={() => {
          setActiveDocId("obrazec-po");
          setDismissedPreviewDocs(new Set());
          setStage("compiling");
        }}
      />
    );
  }


  return (
    <main className="life-event-workspace min-h-screen bg-background pb-10">
      {/* -------------------------------------------------------------------
       * THIN FULL-WIDTH HEADER: Logo (Far Left) · Guide Book Icon + Profile (Far Right)
       * ----------------------------------------------------------------- */}
      <div className="workspace-controls">
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-xs">
          <div className="flex w-full items-center justify-between gap-4 px-5 py-2.5 sm:px-8">
            {/* Far Left: CivicAI Logo */}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2.5 text-foreground hover:opacity-80"
            >
              <Landmark className="h-6 w-6 text-primary" />
              <span className="font-serif text-xl font-bold">CivicAI</span>
            </button>

            {/* Far Right: Guide Book Icon + Profile Circle */}
            <div className="flex shrink-0 items-center gap-3.5">
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Водич за документите"
                    title="Водич за документите"
                    className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl text-foreground transition-transform hover:scale-105 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <GuideBookIcon />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 space-y-2.5 rounded-xl p-4 text-xs">
                  <p className="font-serif text-sm font-bold">Како функционира студиото</p>
                  <p className="text-muted-foreground">
                    <strong>Директен внес:</strong> Кликнете на кое било поле во документот и пишувајте директно — се појавува само курсор.
                  </p>
                  <p className="text-muted-foreground">
                    <strong>ВИ пополнување:</strong> Сивите полиња се предлози од вашиот профил. Користете го сино-црвеното копче во документот за пополнување или бришење на препораките.
                  </p>
                  <div className="border-t border-border pt-2">
                    <button
                      type="button"
                      onClick={() => setStage("picker")}
                      className="cursor-pointer font-semibold text-primary underline"
                    >
                      Промени вид на бизнис / ДДВ опција →
                    </button>
                  </div>
                </PopoverContent>
              </Popover>

              <ProfileMenu />
            </div>
          </div>
        </header>

        {/* -----------------------------------------------------------------
         * STAGE 2: COMPILING INTERSTITIAL ANIMATION
         * --------------------------------------------------------------- */}
        {stage === "compiling" ? (
          <div className="mx-auto max-w-2xl px-4 pt-14">
            <section
              aria-live="polite"
              className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-14 text-center shadow-sm"
            >
              <div className="relative mb-6 flex h-24 w-44 items-center justify-center">
                <div className="absolute h-20 w-14 -translate-x-8 -rotate-12 rounded-md border border-[#991b1b]/50 bg-[#fffdf9] p-1.5 shadow-sm">
                  <div className="h-1.5 w-full bg-[#991b1b]" />
                </div>
                <div className="absolute h-20 w-14 translate-x-8 rotate-12 rounded-md border border-[#2B8A82]/60 bg-[#fffdf9] p-1.5 shadow-sm">
                  <div className="h-1.5 w-full bg-[#2B8A82]" />
                </div>
                <div className="relative z-10 flex h-22 w-16 flex-col justify-between rounded-md border-2 border-primary bg-[#fffdf9] p-2 shadow-md">
                  <div className="h-1.5 w-full bg-primary" />
                  <Layers className="mx-auto h-6 w-6 animate-pulse text-primary" />
                  <div className="h-1 w-full rounded bg-accent" />
                </div>
              </div>

              <h2 className="font-serif text-xl font-bold sm:text-2xl">
                Се компајлираат сите потребни документи…
              </h2>

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {compiledDocs.map((doc, idx) => {
                  const ready = idx < compileTickCount;
                  return (
                    <span
                      key={doc.id}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                        ready
                          ? "border-success/40 bg-success/10 text-success"
                          : "border-border bg-muted/40 text-muted-foreground"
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
          /* ---------------------------------------------------------------
           * STAGE 3: CENTERED DOCUMENT + TOP MINI DOCS + RIGHT-EDGE AI PANEL
           * ------------------------------------------------------------- */
          <div className="w-full px-4 pt-3 sm:px-8">
            {/* Top Strip Above Document: Back (Left) · Mini Document Icons (Centered Above Document) */}
            <div className="relative flex flex-wrap items-center justify-center gap-3 pb-3">
              <div className="left-0 sm:absolute">
                <Button variant="ghost" size="sm" onClick={() => setStage("picker")} className="-ml-2 rounded-xl">
                  <ArrowLeft className="h-4 w-4" /> Назад
                </Button>
              </div>

              <div
                ref={stripRef}
                role="tablist"
                aria-label="Потребни документи"
                className="flex flex-wrap items-center justify-center gap-2.5 overflow-visible px-3 py-1.5"
              >
                {compiledDocs.map((doc, idx) => {
                  const st = perDocStats.get(doc.id);
                  const complete = Boolean(st && st.totalCount > 0 && st.filledCount === st.totalCount);
                  return (
                    <HeaderMiniDocSketch
                      key={doc.id}
                      doc={doc}
                      index={idx}
                      isActive={doc.id === activeDoc.id}
                      isComplete={complete}
                      onSelect={() => {
                        if (dragStateRef.current.moved) {
                          dragStateRef.current.moved = false;
                          return;
                        }
                        setActiveDocId(doc.id);
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Main Workspace: Centered Document Stage · AI Panel Pushed to Far Right at Same Top Height */}
            <div className="flex flex-col items-start gap-6 lg:flex-row lg:justify-between">
              {/* Left Spacer on Wide Screens so Document Stays Visually Centered */}
              <div className="hidden xl:block xl:w-[140px] xl:shrink-0" aria-hidden="true" />

              {/* Center Document Column */}
              <div className="mx-auto min-w-0 w-full max-w-[920px] flex-1">
                {/* Central A4 Stage + Left (<) & Right (>) Arrows + Bare "2/5" Widget */}
                <div className="relative flex items-center justify-center gap-2 sm:gap-3">
                  {/* Left (<) Arrow */}
                  <button
                    type="button"
                    onClick={goPrevDoc}
                    disabled={activeIndex === 0}
                    aria-label="Претходен документ"
                    className="sticky top-1/2 z-10 grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-border bg-card text-foreground shadow-sm transition-all hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  {/* Document Wrapper: Active A4 Paper + Inside Blue-Red Pill + Aligned Export Button */}
                  <div className="min-w-0 flex-1 max-w-[820px]">
                    <div ref={paperRef} className="relative">
                      <OfficialBusinessFormPaper
                        doc={activeDoc}
                        entityType={config.entityType}
                        values={docValues}
                        previewValues={activePreviewValues}
                        checkboxValues={checkboxValues}
                        recentlyFilledKeys={recentlyFilledKeys}
                        onFieldChange={handleFieldChange}
                        onCheckboxChange={handleCheckboxChange}
                        dateStr={nowDateStr}
                      />

                      {/* Blue-Red Split Pill INSIDE bottom-right of the document (per sketch) */}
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

                    {/* Export Button aligned directly with the bottom-right corner of the document */}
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
                          <Button
                            variant="ghost"
                            className="w-full justify-start text-xs"
                            onClick={() => exportPdf("all")}
                          >
                            Преземи ги сите документи (PDF)
                          </Button>
                          <Button
                            variant="ghost"
                            className="w-full justify-start text-xs"
                            onClick={() => exportPdf("current")}
                          >
                            Преземи го само овој документ (PDF)
                          </Button>
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>

                  {/* Right Column: Bare "2/5" Widget + Right (>) Arrow */}
                  <div className="sticky top-1/2 z-10 flex shrink-0 flex-col items-center gap-3">
                    <span
                      aria-label={`Документ ${activeIndex + 1} од ${compiledDocs.length}`}
                      className="rounded-full border border-border bg-card px-2.5 py-1 font-mono text-xs font-bold text-foreground shadow-2xs"
                    >
                      {activeIndex + 1}/{compiledDocs.length}
                    </span>

                    <button
                      type="button"
                      onClick={goNextDoc}
                      disabled={activeIndex === compiledDocs.length - 1}
                      aria-label="Следен документ"
                      className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-border bg-card text-foreground shadow-sm transition-all hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right-Side Shrinkable AI Assistant Window */}
              <DocumentAssistant title={activeDoc.officialTitle} paperRef={paperRef} />
            </div>
          </div>
        )}
      </div>

      {/* Print-Only Full Packet Container (mounts on print so screen typing stays 6x faster) */}
      {isPrinting && (
        <section className="form-previews hidden print:block" aria-hidden="true">
          <div>
            {(printScope === "current" ? [activeDoc] : compiledDocs).map((doc) => (
              <OfficialBusinessFormPaper
                key={doc.id}
                doc={doc}
                entityType={config.entityType}
                values={docValues}
                previewValues={{}}
                checkboxValues={checkboxValues}
                recentlyFilledKeys={new Set()}
                onFieldChange={() => {}}
                dateStr={nowDateStr}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
