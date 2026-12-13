import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DocumentAssistant } from "@/components/DocumentAssistant";
import { entityForDocumentChoice, updateDocumentChoice } from "@/lib/document-controls";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Landmark,
  Layers,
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
  compileRequiredBusinessDocuments,
  getDefaultDocumentCheckboxes,
  getDocumentCompletionStats,
  type BusinessCompilationConfig,
  type OfficialDocumentId,
  type OfficialDocumentSpec,
} from "@/lib/business-documents";
import { transliterateToLatin, withBusinessDefaults } from "@/lib/business-legal-texts";
import { OfficialBusinessFormPaper } from "@/components/OfficialBusinessForms";
import { BusinessStartPicker } from "@/components/BusinessStartPicker";
import { ProfileMenu } from "@/components/ProfileMenu";

/** Guide Book icon with circled 'i'. */
function GuideBookIcon() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="h-7 w-7"
    >
      <path
        d="M15 9h31v38H15a5 5 0 0 0-5 5V14a5 5 0 0 1 5-5Z"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path
        d="M10 52a5 5 0 0 0 5 5h31V47H15a5 5 0 0 0-5 5Z"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <line x1="17" y1="52" x2="46" y2="52" stroke="currentColor" strokeWidth="2.8" />
      <circle cx="30" cy="27" r="10.5" stroke="#22c1c3" strokeWidth="3.5" />
      <circle cx="30" cy="22.3" r="1.7" fill="#22c1c3" />
      <path d="M30 26.5v6" stroke="#22c1c3" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Header miniature document sketch with short label below.
 * Keeps constant 1px border on the paper icon so inner sketch lines never shift when clicked.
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
      className="group flex cursor-pointer select-none flex-col items-center gap-1 focus-visible:outline-none"
    >
      <div
        className={`relative flex h-[50px] w-[38px] shrink-0 flex-col justify-between overflow-hidden rounded-[6px] border bg-[#fffdf9] p-1 transition-[transform,opacity,border-color,box-shadow] duration-150 group-focus-visible:ring-2 group-focus-visible:ring-ring ${
          isActive
            ? "-translate-y-0.5 border-primary ring-2 ring-primary/25 shadow-[inset_0_0_0_1px_var(--color-primary),0_1px_2px_0_rgb(0_0_0/0.05)]"
            : "border-[#cfc8ba] opacity-80 group-hover:border-primary/50 group-hover:opacity-100"
        }`}
      >
        <div className="w-full">
          <div className="flex items-center justify-between gap-0.5">
            <span className={`h-1.5 w-1.5 rounded-[1px] ${headerColor}`} />
            <span className={`h-1.5 w-3.5 rounded-[1px] ${headerColor}`} />
          </div>
          <div className={`mt-0.5 h-[1.5px] w-full ${headerColor}`} />

          {doc.theme === "legal-serif" ? (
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
      </div>

      <span
        className={`max-w-[78px] text-center text-[10px] leading-tight ${
          isActive ? "font-bold text-primary" : "font-medium text-muted-foreground group-hover:text-foreground"
        }`}
      >
        {doc.thumbnailLabel}
      </span>
    </button>
  );
}

function splitStreetAndNumber(raw: string): { street: string; number: string } {
  const trimmed = raw.trim();
  const match = /^(.*?)\s+(?:бр\.?\s*)?(\d+[А-Яа-яA-Za-z0-9/-]*)$/i.exec(trimmed);
  if (match?.[1] && match[2]) {
    return { street: match[1].trim(), number: match[2].trim() };
  }
  return { street: trimmed, number: "" };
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
  const { profile: savedProfile } = useCitizenProfile();

  const nowDateStr = useMemo(() => {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.${now.getFullYear()}`;
  }, []);

  const [config, setConfig] = useState<BusinessCompilationConfig>({
    entityType: initialEntityType,
    sector: initialSector,
    includeVat: false,
  });

  const [stage, setStage] = useState<"picker" | "compiling" | "studio">(
    skipStartPicker ? "compiling" : "picker",
  );
  const [compileTickCount, setCompileTickCount] = useState(1);

  const [docValues, setDocValues] = useState<Partial<CitizenProfileData>>(() => ({
    docDate: nowDateStr,
    foundingCapital: "5.000",
    capitalCurrency: "евра",
    capitalAmount: "5.000 евра",
    member1Percent: "50",
    member2Percent: "50",
    member1Contribution: "2.500 евра",
    member2Contribution: "2.500 евра",
  }));

  // Tracks fields explicitly edited independently by the user (e.g. custom manager != founder)
  const overriddenKeysRef = useRef<Set<keyof CitizenProfileData>>(new Set());

  const [checkboxValues, setCheckboxValues] = useState<Record<string, boolean>>(() =>
    getDefaultDocumentCheckboxes(initialEntityType),
  );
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

  const compiledDocs = useMemo(() => compileRequiredBusinessDocuments(config), [config]);

  const activeIndex = useMemo(() => {
    const idx = compiledDocs.findIndex((d) => d.id === activeDocId);
    return idx >= 0 ? idx : 0;
  }, [compiledDocs, activeDocId]);

  const activeDoc = compiledDocs[activeIndex] ?? compiledDocs[0]!;

  // Sync entity checkboxes when entityType changes in picker or in Образец ПО
  useEffect(() => {
    setCheckboxValues((prev) => {
      const defaults = getDefaultDocumentCheckboxes(config.entityType);
      return {
        ...prev,
        ...Object.fromEntries(Object.entries(defaults).filter(([key]) => key.startsWith("po-type-"))),
      };
    });
  }, [config.entityType]);

  // Resolved live values across all documents (founder -> manager defaults, seat city -> {city}, etc.)
  const effectiveDocValues = useMemo(
    () => withBusinessDefaults(docValues, { overriddenKeys: overriddenKeysRef.current }),
    [docValues],
  );

  // Build AI ghost preview values from saved citizen profile + sector defaults
  const basePreviewValues = useMemo<Partial<CitizenProfileData>>(
    () => withBusinessDefaults(buildSectorPreviewProfile(config.sector, savedProfile)),
    [config.sector, savedProfile],
  );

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

  useEffect(() => {
    const container = stripRef.current;
    if (!container) return;
    const btn = container.children[activeIndex] as HTMLElement | undefined;
    if (btn && typeof btn.scrollIntoView === "function") {
      btn.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    }
  }, [activeIndex]);

  const activeStats = useMemo(
    () => getDocumentCompletionStats(activeDoc, effectiveDocValues, activePreviewValues),
    [activeDoc, effectiveDocValues, activePreviewValues],
  );

  const perDocStats = useMemo(() => {
    const map = new Map<OfficialDocumentId, ReturnType<typeof getDocumentCompletionStats>>();
    for (const d of compiledDocs) {
      const pv = dismissedPreviewDocs.has(d.id) ? {} : basePreviewValues;
      map.set(d.id, getDocumentCompletionStats(d, effectiveDocValues, pv));
    }
    return map;
  }, [compiledDocs, effectiveDocValues, basePreviewValues, dismissedPreviewDocs]);

  function clearTimers() {
    for (const t of cascadeTimersRef.current) clearTimeout(t);
    cascadeTimersRef.current = [];
  }

  function applyLinkedUpdate(
    prev: Partial<CitizenProfileData>,
    key: keyof CitizenProfileData,
    value: string,
    markOverride: boolean,
  ): Partial<CitizenProfileData> {
    const next: Partial<CitizenProfileData> = { ...prev, [key]: value };
    const ov = overriddenKeysRef.current;
    if (markOverride) ov.add(key);

    // Founder 1 name two-way sync + manager1 default mirror
    if (key === "firstName" || key === "lastName") {
      const fn = (key === "firstName" ? value : (prev.firstName ?? "")).trim();
      const ln = (key === "lastName" ? value : (prev.lastName ?? "")).trim();
      const combined = `${fn} ${ln}`.trim();
      next.fullName = combined;
      if (!ov.has("managerName")) next.managerName = combined;
    } else if (key === "fullName") {
      const parts = value.trim().split(/\s+/).filter(Boolean);
      next.firstName = parts[0] ?? "";
      next.lastName = parts.slice(1).join(" ");
      if (!ov.has("managerName")) next.managerName = value;
    }

    // Founder 1 -> Manager 1 defaults when manager wasn't overridden
    if (key === "citizenship" && !ov.has("managerCitizenship")) next.managerCitizenship = value;
    if (key === "embg" && !ov.has("managerEmbg")) next.managerEmbg = value;
    if (key === "idCardNumber" && !ov.has("managerIdCard")) next.managerIdCard = value;
    if (key === "occupation" && !ov.has("managerOccupation")) next.managerOccupation = value;

    // Founder 1 address two-way sync
    if (key === "street" || key === "houseNumber") {
      const st = (key === "street" ? value : (prev.street ?? "")).trim();
      const no = (key === "houseNumber" ? value : (prev.houseNumber ?? "")).trim();
      const addr = st ? (no ? `${st} бр. ${no}` : st) : "";
      next.address = addr;
      if (!ov.has("managerStreet")) next.managerStreet = key === "street" ? value : (prev.street ?? "");
      if (!ov.has("managerHouseNumber")) next.managerHouseNumber = key === "houseNumber" ? value : (prev.houseNumber ?? "");
      if (!ov.has("managerAddress")) next.managerAddress = addr;
    } else if (key === "address") {
      const parsed = splitStreetAndNumber(value);
      next.street = parsed.street;
      if (parsed.number) next.houseNumber = parsed.number;
      if (!ov.has("managerAddress")) next.managerAddress = value;
      if (!ov.has("managerStreet")) next.managerStreet = parsed.street;
      if (!ov.has("managerHouseNumber") && parsed.number) next.managerHouseNumber = parsed.number;
    }

    // Manager 1 address two-way sync
    if (key === "managerStreet" || key === "managerHouseNumber") {
      const st = (key === "managerStreet" ? value : (prev.managerStreet ?? "")).trim();
      const no = (key === "managerHouseNumber" ? value : (prev.managerHouseNumber ?? "")).trim();
      next.managerAddress = st ? (no ? `${st} бр. ${no}` : st) : "";
    } else if (key === "managerAddress") {
      const parsed = splitStreetAndNumber(value);
      next.managerStreet = parsed.street;
      if (parsed.number) next.managerHouseNumber = parsed.number;
    }

    // Founder 2 -> Manager 2 defaults
    if (key === "coFounderName" && !ov.has("manager2Name")) next.manager2Name = value;
    if (key === "coFounderCitizenship" && !ov.has("manager2Citizenship")) next.manager2Citizenship = value;
    if (key === "coFounderEmbg" && !ov.has("manager2Embg")) next.manager2Embg = value;
    if (key === "coFounderIdCard" && !ov.has("manager2IdCard")) next.manager2IdCard = value;
    if (key === "coFounderOccupation" && !ov.has("manager2Occupation")) next.manager2Occupation = value;

    if (key === "coFounderStreet" || key === "coFounderHouseNumber") {
      const st = (key === "coFounderStreet" ? value : (prev.coFounderStreet ?? "")).trim();
      const no = (key === "coFounderHouseNumber" ? value : (prev.coFounderHouseNumber ?? "")).trim();
      const addr = st ? (no ? `${st} бр. ${no}` : st) : "";
      next.coFounderAddress = addr;
      if (!ov.has("manager2Street")) next.manager2Street = key === "coFounderStreet" ? value : (prev.coFounderStreet ?? "");
      if (!ov.has("manager2HouseNumber")) next.manager2HouseNumber = key === "coFounderHouseNumber" ? value : (prev.coFounderHouseNumber ?? "");
      if (!ov.has("manager2Address")) next.manager2Address = addr;
    } else if (key === "coFounderAddress") {
      const parsed = splitStreetAndNumber(value);
      next.coFounderStreet = parsed.street;
      if (parsed.number) next.coFounderHouseNumber = parsed.number;
      if (!ov.has("manager2Address")) next.manager2Address = value;
      if (!ov.has("manager2Street")) next.manager2Street = parsed.street;
      if (!ov.has("manager2HouseNumber") && parsed.number) next.manager2HouseNumber = parsed.number;
    }

    // Firm name -> shortName & Latin name
    if (key === "companyName") {
      if (!ov.has("shortName")) next.shortName = value;
      if (!ov.has("companyNameLatin")) next.companyNameLatin = transliterateToLatin(value);
    }

    // Seat address two-way sync
    if (key === "companyStreet" || key === "companyHouseNumber") {
      const st = (key === "companyStreet" ? value : (prev.companyStreet ?? "")).trim();
      const no = (key === "companyHouseNumber" ? value : (prev.companyHouseNumber ?? "")).trim();
      next.companyAddress = st ? (no ? `${st} бр. ${no}` : st) : "";
    } else if (key === "companyAddress") {
      const parsed = splitStreetAndNumber(value);
      next.companyStreet = parsed.street;
      if (parsed.number) next.companyHouseNumber = parsed.number;
    }

    if (key === "city" && !ov.has("companyCity") && !prev.companyCity?.trim()) {
      next.companyCity = value;
    }

    // Capital sync between Образец ПО and Договор за основање
    if (key === "foundingCapital" || key === "capitalCurrency") {
      const cap = (key === "foundingCapital" ? value : (prev.foundingCapital ?? "5.000")).trim();
      const cur = (key === "capitalCurrency" ? value : (prev.capitalCurrency ?? "евра")).trim();
      if (!ov.has("capitalAmount") && cap) next.capitalAmount = cur ? `${cap} ${cur}` : cap;
    }

    return next;
  }

  function handleFieldChange(key: keyof CitizenProfileData, value: string) {
    setDocValues((prev) => applyLinkedUpdate(prev, key, value, true));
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
        setDocValues((prev) => applyLinkedUpdate(prev, key, val, false));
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
    flushSync(() => {
      setPrintScope(scope);
      setIsPrinting(true);
    });
    window.print();
  }

  if (!active) return null;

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
                    aria-label="Водич за документите"
                    title="Водич за документите"
                    className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl text-foreground transition-transform hover:scale-105 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <GuideBookIcon />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-84 space-y-2.5 rounded-xl p-4 text-xs">
                  <p className="font-serif text-sm font-bold">Водич и правен основ на пакетот</p>
                  <p className="text-muted-foreground">
                    <strong>Споделени податоци:</strong> Основачот, називот, седиштето, управителот, шифрата на дејност и телефонот се внесуваат еднаш и се синхронизираат низ целиот пакет.
                  </p>
                  <ul className="space-y-1 border-t border-border pt-2 text-[11px] text-muted-foreground">
                    <li>
                      <strong>ЗТД чл. 170 став 3:</strong> еден основач донесува Изјава за основање (ДООЕЛ).
                    </li>
                    <li>
                      <strong>ЗТД чл. 29 и 32:</strong> задолжителни изјави од основачите.
                    </li>
                    <li>
                      <strong>ЗТД чл. 183:</strong> изјава од управителот за прифаќање на именувањето.
                    </li>
                    <li>
                      <strong>ПДОО и основна главнина:</strong> согласно Законот за трговските друштва.
                    </li>
                    <li>
                      <strong>ДДВ-01:</strong> согласно Законот за данокот на додадена вредност (ЕДБ доаѓа преку Централниот регистар).
                    </li>
                    <li>
                      <strong>АХВ (Закон за безбедност на храната):</strong> чл. 48 став 2 и чл. 49 за регистрација на објекти со храна (по чл. 51 за храна од животинско потекло е потребно одобрение на посебен образец).
                    </li>
                  </ul>
                  <div className="border-t border-border pt-2">
                    <button
                      type="button"
                      onClick={() => setStage("picker")}
                      className="cursor-pointer font-semibold text-primary underline"
                    >
                      Промени правна форма / дејност / ДДВ →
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
          <div className="w-full px-4 pt-3 sm:px-8">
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
                className="flex flex-wrap items-start justify-center gap-3 overflow-visible px-3 py-1.5"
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
                      onSelect={() => setActiveDocId(doc.id)}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col items-start gap-6 lg:flex-row lg:justify-between">
              <div className="hidden xl:block xl:w-[140px] xl:shrink-0" aria-hidden="true" />

              <div className="mx-auto min-w-0 w-full max-w-[920px] flex-1">
                <div className="relative flex items-center justify-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={goPrevDoc}
                    disabled={activeIndex === 0}
                    aria-label="Претходен документ"
                    className="sticky top-1/2 z-10 grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-border bg-card text-foreground shadow-sm transition-all hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  <div className="min-w-0 max-w-[820px] flex-1">
                    <div ref={paperRef} className="relative">
                      <OfficialBusinessFormPaper
                        doc={activeDoc}
                        entityType={config.entityType}
                        values={effectiveDocValues}
                        previewValues={activePreviewValues}
                        checkboxValues={checkboxValues}
                        recentlyFilledKeys={recentlyFilledKeys}
                        onFieldChange={handleFieldChange}
                        onCheckboxChange={handleCheckboxChange}
                        dateStr={nowDateStr}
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

              <DocumentAssistant title={activeDoc.officialTitle} paperRef={paperRef} />
            </div>
          </div>
        )}
      </div>

      {/* Print-Only Full Packet Container: prints every compiled document */}
      {isPrinting && (
        <section className="form-previews hidden print:block" aria-hidden="true">
          <div>
            {(printScope === "current" ? [activeDoc] : compiledDocs).map((doc) => (
              <OfficialBusinessFormPaper
                key={doc.id}
                doc={doc}
                entityType={config.entityType}
                values={effectiveDocValues}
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
