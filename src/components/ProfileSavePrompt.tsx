import { useEffect, useState } from "react";
import { Check, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCitizenProfile, type CitizenProfileData } from "@/lib/citizen-profile";
import type { ProfileUpdate } from "@/lib/profile-sections";
import {
  extractCitizenFieldsFromMessage,
  type ExtractedProfileChip,
} from "@/lib/profile-extractor";

/**
 * Sleek in-chat memory prompt card.
 * Only saves data once the citizen explicitly clicks "Да, зачувај".
 */
const NO_UPDATES: ProfileUpdate[] = [];

export function ProfileSavePrompt({
  latestRawMessage,
  profileUpdates = NO_UPDATES,
}: {
  latestRawMessage: string;
  profileUpdates?: ProfileUpdate[];
}) {
  const { vaultLocked, profile, saveProfileUpdates, setProfileDialogOpen } = useCitizenProfile();
  const [updates, setUpdates] = useState<ProfileUpdate[]>([]);
  const [notice, setNotice] = useState("");
  const [pendingFields, setPendingFields] = useState<Partial<CitizenProfileData> | null>(null);
  const [chips, setChips] = useState<ExtractedProfileChip[]>([]);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    setPendingFields(null);
    setChips([]);
    setUpdates([]);
    setNotice("");
    setSaveState("idle");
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

  useEffect(() => {
    setUpdates(profileUpdates);
    setSaveState("idle");
  }, [profileUpdates]);

  useEffect(() => {
    if (saveState !== "saved") return;
    const timer = setTimeout(() => {
      setSaveState("idle");
      setNotice("");
    }, 3000);
    return () => clearTimeout(timer);
  }, [saveState]);

  if (chips.length === 0 && updates.length === 0 && saveState !== "saved") return null;

  async function handleConfirmSave() {
    setSaveState("saving");
    try {
      const encrypted = (await saveProfileUpdates(updates, pendingFields ?? {})).savedEncrypted;
      setNotice(
        encrypted
          ? "Зачувано енкриптирано на вашиот профил."
          : "Зачувано само во меморијата на оваа страница; можете да го прегледате на профилот.",
      );
      setPendingFields(null);
      setChips([]);
      setUpdates([]);
      setSaveState("saved");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Не успеа зачувувањето.");
      setSaveState("idle");
    }
  }

  function handleDismiss() {
    setUpdates([]);
    setPendingFields(null);
    setChips([]);
    setSaveState("idle");
  }

  const totalItems = chips.length + updates.length;

  return (
    <div
      role="region"
      aria-label="Зачувување податоци на профил"
      className="mx-3 mb-2.5 animate-in fade-in slide-in-from-bottom-2 rounded-2xl border border-border/80 bg-card p-4 shadow-md ring-1 ring-black/5 duration-200 dark:ring-white/10"
    >
      {saveState === "saved" ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
              <Check className="h-3.5 w-3.5 stroke-[3]" />
            </span>
            <span>{notice}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setProfileDialogOpen(true)}
              className="cursor-pointer text-xs font-semibold text-primary underline"
            >
              Отвори Профил
            </button>
            <button
              type="button"
              aria-label="Затвори известување"
              onClick={() => {
                setSaveState("idle");
                setNotice("");
              }}
              className="cursor-pointer rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Subtle Header */}
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span>Да ги зачувам овие податоци во меморијата?</span>
          </div>

          {/* Central Focus: Large, Prominent Data Cards */}
          <div className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <div
                key={chip.key}
                className="flex min-w-[160px] flex-1 items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/45 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <span className="block text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground">
                    {chip.label}
                  </span>
                  <span className="mt-0.5 block break-words text-base font-bold text-foreground">
                    {chip.displayValue}
                  </span>
                </div>
                {totalItems > 1 && (
                  <button
                    type="button"
                    aria-label={`Отфрли ${chip.label}`}
                    onClick={() => {
                      setChips((prev) => prev.filter((c) => c.key !== chip.key));
                      setPendingFields((prev) => {
                        const next = { ...prev };
                        delete next[chip.key];
                        return next;
                      });
                    }}
                    className="cursor-pointer rounded-md px-1.5 py-0.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}

            {updates.map((update, index) => (
              <div
                key={`${update.label}-${index}`}
                className="flex min-w-[160px] flex-1 items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/45 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <span className="block text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground">
                    {update.section_title} · {update.label}
                  </span>
                  <span className="mt-0.5 block break-words text-base font-bold text-foreground">
                    {update.value}
                  </span>
                </div>
                {totalItems > 1 && (
                  <button
                    type="button"
                    aria-label={`Отфрли ${update.label}`}
                    onClick={() => setUpdates((prev) => prev.filter((_, i) => i !== index))}
                    className="cursor-pointer rounded-md px-1.5 py-0.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          {notice && (
            <p role="alert" className="text-xs text-destructive">
              {notice}
            </p>
          )}

          {/* Clean Action Row */}
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              disabled={saveState === "saving"}
              className="h-8 rounded-full px-3.5 text-xs"
            >
              Не
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleConfirmSave()}
              disabled={saveState === "saving" || vaultLocked}
              className="h-8 gap-1.5 rounded-full px-4 text-xs font-semibold"
            >
              {saveState === "saving" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Се зачувува…
                </>
              ) : (
                "Да, зачувај"
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
