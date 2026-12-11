import { useEffect, useState } from "react";
import { Check, Loader2, Lock, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCitizenProfile, type CitizenProfileData } from "@/lib/citizen-profile";
import {
  extractCitizenFieldsFromMessage,
  type ExtractedProfileChip,
} from "@/lib/profile-extractor";

/**
 * Slides up above the chat input whenever the citizen sends a message containing
 * personal data (Name, EMBG, Address, Municipality, Phone, Email).
 * Runs 100% locally in the browser; cloud LLM still receives only sanitized [ЕМБГ_ЗАШТИТЕН].
 */
export function ProfileSavePrompt({ latestRawMessage }: { latestRawMessage: string }) {
  const { user, profile, saveProfileFields, setProfileDialogOpen } = useCitizenProfile();
  const [pendingFields, setPendingFields] = useState<Partial<CitizenProfileData> | null>(null);
  const [chips, setChips] = useState<ExtractedProfileChip[]>([]);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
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

  if (!pendingFields || chips.length === 0) return null;

  async function handleConfirmSave() {
    if (!pendingFields) return;
    setSaveState("saving");
    await new Promise((resolve) => setTimeout(resolve, 360));
    await saveProfileFields(pendingFields);
    setSaveState("saved");

    if (!user) {
      // Prompt sign-in right after saving to session so it also encrypts into Supabase
      setTimeout(() => {
        setProfileDialogOpen(true);
      }, 650);
    }

    setTimeout(() => {
      setPendingFields(null);
      setChips([]);
      setSaveState("idle");
    }, 1500);
  }

  function handleDismiss() {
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
          <span>Зачувано и енкриптирано на вашиот профил!</span>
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
              </span>
            ))}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
              <Lock className="h-3 w-3 shrink-0 text-emerald-600" />
              Напомена: Сите зачувани податоци се целосно енкриптирани (AES-256).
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
                disabled={saveState === "saving"}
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
