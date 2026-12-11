import { useEffect, useState } from "react";
import { Check, Loader2, Lock, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCitizenProfile, type CitizenProfileData } from "@/lib/citizen-profile";
import type { ProfileUpdate } from "@/lib/profile-sections";
import {
  extractCitizenFieldsFromMessage,
  type ExtractedProfileChip,
} from "@/lib/profile-extractor";

/**
 * Slides up above the chat input whenever the citizen sends a message containing
 * personal data (Name, EMBG, Address, Municipality, Phone, Email).
 * Runs 100% locally in the browser; cloud LLM still receives only sanitized [ЕМБГ_ЗАШТИТЕН].
 */
const NO_UPDATES: ProfileUpdate[] = [];
export function ProfileSavePrompt({ latestRawMessage, profileUpdates = NO_UPDATES }: { latestRawMessage: string; profileUpdates?: ProfileUpdate[] }) {
  const { user, vaultLocked, profile, saveProfileFields, saveProfileUpdates } = useCitizenProfile();
  const [updates, setUpdates] = useState<ProfileUpdate[]>([]);
  const [notice, setNotice] = useState("");
  const [pendingFields, setPendingFields] = useState<Partial<CitizenProfileData> | null>(null);
  const [chips, setChips] = useState<ExtractedProfileChip[]>([]);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    setPendingFields(null); setChips([]); setUpdates([]); setNotice(""); setSaveState("idle");
    if (!latestRawMessage.trim()) return;
    const extracted = extractCitizenFieldsFromMessage(latestRawMessage, profile);
    if (extracted.chips.length > 0) {
      setPendingFields(extracted.fields);
      setChips(extracted.chips);
      setSaveState("idle");
    }
    // Only evaluate when a new raw message is submitted
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestRawMessage]);

  useEffect(() => { setUpdates(profileUpdates); setSaveState("idle"); }, [profileUpdates]);

  if (chips.length === 0 && updates.length === 0 && saveState !== "saved") return null;

  async function handleConfirmSave() {
    setSaveState("saving");
    try {
      const encrypted = (await saveProfileUpdates(updates, pendingFields ?? {})).savedEncrypted;
      setNotice(encrypted ? "Зачувано енкриптирано на вашиот профил." : "Зачувано само во меморијата на оваа страница; не е потврдено зачувување во Cloud.");
      setPendingFields(null); setChips([]); setUpdates([]); setSaveState("saved");
    } catch (e) { setNotice(e instanceof Error ? e.message : "Не успеа зачувувањето."); setSaveState("idle"); }
  }

  function handleDismiss() {
    setUpdates([]);
    setPendingFields(null);
    setChips([]);
    setSaveState("idle");
  }

  return (
    <div
      role="region"
      aria-label="Зачувување податоци на профил"
      className="mx-3 mb-2 animate-in fade-in slide-in-from-bottom-2 rounded-xl border border-primary/25 bg-accent/25 p-3 shadow-xs duration-200"
    >
      {saveState === "saved" ? (
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-600 text-white">
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </span>
          <span>{notice}</span>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>Да ги зачувам овие податоци на вашиот профил?</span>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Затвори предлог"
              className="cursor-pointer text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {chips.map((chip) => (
              <span
                key={chip.key}
                className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-foreground"
              >
                <span className="text-muted-foreground">{chip.label}:</span>{" "}
                <strong>{chip.displayValue}</strong>
                <button type="button" aria-label={`Отфрли ${chip.label}`} onClick={() => { setChips((prev) => prev.filter((c) => c.key !== chip.key)); setPendingFields((prev) => { const next = { ...prev }; delete next[chip.key]; return next; }); }}> ×</button>
              </span>
            ))}
            {updates.map((update, index) => <span key={`${update.label}-${index}`} className="rounded-lg border border-border bg-card p-2 text-xs">{update.section_title} — {update.label}: <strong>{update.value}</strong><button type="button" aria-label={`Отфрли ${update.label}`} onClick={() => setUpdates((prev) => prev.filter((_, i) => i !== index))}> ×</button></span>)}
          </div>
          {notice && <p role="alert" className="mt-2 text-xs">{notice}</p>}

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
              <Lock className="h-3 w-3 shrink-0 text-emerald-600" />
              {user ? "Cloud зачувување само со отклучен профил (AES-256-GCM)." : "Без најава: само во меморијата до освежување."}
            </span>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleDismiss}
                disabled={saveState === "saving"}
                className="h-7 px-2.5 text-xs"
              >
                Не
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => void handleConfirmSave()}
                disabled={saveState === "saving" || vaultLocked}
                className="h-7 gap-1.5 rounded-full px-3.5 text-xs"
              >
                {saveState === "saving" ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" /> Се енкриптира…
                  </>
                ) : (
                  "Да, зачувај"
                )}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
