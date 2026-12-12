// The chat window. Messages live only in React state (they disappear on page reload).
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  ImagePlus,
  ListOrdered,
  Loader2,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import {
  askCivicAI,
  askCivicImageAI,
  type ChatTurn,
  type CivicAnswer,
} from "@/lib/civic-ai.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sanitizeChatHistory, sanitizeCitizenText } from "@/lib/privacy";
import { PrivacyShieldBadge } from "@/components/PrivacyShieldBadge";
import { getLifeEvent, type LifeEventId } from "@/lib/life-events";
import { TtsSpeakButton } from "@/components/MultimodalControls";
import {
  DirectMediaControls,
  readImageFileAsDataUrl,
} from "@/components/DirectMediaControls";
import { VerificationBadge } from "@/components/VerificationBadge";
import { ProfileSavePrompt } from "@/components/ProfileSavePrompt";
import { useCitizenProfile } from "@/lib/citizen-profile";
import type { ProfileUpdate } from "@/lib/profile-sections";

type Message =
  | { role: "user"; id: string; text: string; imageDataUrl?: string | undefined; imageName?: string | undefined }
  | { role: "assistant"; answer: CivicAnswer }
  | {
      role: "image-assistant";
      id: string;
      userMsgId: string;
      answer: string;
      extractedFields: ProfileUpdate[];
      saveStatus: "pending" | "extracting" | "saved" | "dismissed";
    }
  | { role: "error"; text: string };

const CHAT_TIMEOUT_MS = 40_000;

export function Chat({
  preset,
  onBusyChange,
  onLifeEvent,
  placeholder,
  emptyHint,
  className,
}: {
  preset: { text: string; id: number } | null;
  onBusyChange?: (busy: boolean) => void;
  onLifeEvent?: (id: LifeEventId) => void;
  placeholder?: string;
  emptyHint?: string;
  className?: string;
}) {
  const ask = useServerFn(askCivicAI);
  const askImage = useServerFn(askCivicImageAI);
  const { saveProfileUpdates, setProfileDialogOpen } = useCitizenProfile();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pendingImage, setPendingImage] = useState<{ dataUrl: string; name: string } | null>(null);
  const [multimodalError, setMultimodalError] = useState<string | null>(null);
  const [draggingFile, setDraggingFile] = useState(false);
  const [extractingUserMsgId, setExtractingUserMsgId] = useState<string | null>(null);
  const [profileUpdates, setProfileUpdates] = useState<NonNullable<CivicAnswer["profile_updates"]>>(
    [],
  );
  const [latestRawMessage, setLatestRawMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const dragDepthRef = useRef(0);

  useEffect(() => {
    onBusyChange?.(loading);
  }, [loading, onBusyChange]);

  async function attachImageFile(file: File) {
    setMultimodalError(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      setPendingImage({ dataUrl, name: file.name });
      inputRef.current?.focus();
    } catch (err) {
      setMultimodalError(err instanceof Error ? err.message : "Не успеа вчитувањето на сликата.");
    }
  }

  async function send(rawQuestion: string) {
    if (loading) return;
    const trimmedRaw = rawQuestion.trim();
    const attached = pendingImage;

    if (!trimmedRaw && !attached) return;

    const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    // 1. If an image is attached, show it in chat and ask the Vision AI directly
    if (attached) {
      const displayQuestion = trimmedRaw || "Погледни ја оваа слика.";
      setMessages((prev) => [
        ...prev,
        {
          role: "user",
          id: msgId,
          text: displayQuestion,
          imageDataUrl: attached.dataUrl,
          imageName: attached.name,
        },
      ]);
      setPendingImage(null);
      setInput("");
      if (inputRef.current) inputRef.current.style.height = "auto";
      setLoading(true);
      try {
        const res = await askImage({
          data: { image: attached.dataUrl, question: sanitizeCitizenText(displayQuestion) },
        });
        setMessages((prev) => [
          ...prev,
          {
            role: "image-assistant",
            id: `img-ans-${Date.now()}`,
            userMsgId: msgId,
            answer: res.answer,
            extractedFields: res.extracted_fields,
            saveStatus: res.has_profile_info && res.extracted_fields.length > 0 ? "pending" : "dismissed",
          },
        ]);
      } catch (err) {
        const text = err instanceof Error ? err.message : "Нешто тргна наопаку.";
        setMessages((prev) => [...prev, { role: "error", text }]);
      } finally {
        setLoading(false);
        inputRef.current?.focus();
      }
      return;
    }

    // 2. Standard text RAG question
    setLatestRawMessage(trimmedRaw);
    const question = sanitizeCitizenText(trimmedRaw);
    if (!question) return;

    const history: ChatTurn[] = sanitizeChatHistory(
      messages.flatMap((m): ChatTurn[] =>
        m.role === "user"
          ? [{ role: "user", content: m.text }]
          : m.role === "assistant"
            ? [{ role: "assistant", content: m.answer.summary + "\n" + m.answer.explanation }]
            : m.role === "image-assistant"
              ? [{ role: "assistant", content: m.answer }]
              : [],
      ),
    );

    setMessages((prev) => [...prev, { role: "user", id: msgId, text: question }]);
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    setLoading(true);
    try {
      // Safety net for a stalled connection: never leave the spinner running.
      let timer: ReturnType<typeof setTimeout> | undefined;
      const answer = await Promise.race([
        ask({ data: { question, history } }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("Одговорот трае предолго. Обидете се повторно.")),
            CHAT_TIMEOUT_MS,
          );
        }),
      ]).finally(() => clearTimeout(timer));
      setProfileUpdates(answer.profile_updates ?? []);
      setMessages((prev) => [...prev, { role: "assistant", answer }]);
    } catch (err) {
      const text = err instanceof Error ? err.message : "Нешто тргна наопаку.";
      setMessages((prev) => [...prev, { role: "error", text }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  async function handleSaveImageProfile(assistantMsgId: string, userMsgId: string, fields: ProfileUpdate[]) {
    setMessages((prev) =>
      prev.map((m) =>
        m.role === "image-assistant" && m.id === assistantMsgId ? { ...m, saveStatus: "extracting" } : m,
      ),
    );
    setExtractingUserMsgId(userMsgId);

    // Let the scanning animation play smoothly over the image while saving
    await new Promise((r) => setTimeout(r, 950));
    await saveProfileUpdates(fields, {});

    setExtractingUserMsgId(null);
    setMessages((prev) =>
      prev.map((m) =>
        m.role === "image-assistant" && m.id === assistantMsgId ? { ...m, saveStatus: "saved" } : m,
      ),
    );
  }

  function handleDismissImageProfile(assistantMsgId: string) {
    setMessages((prev) =>
      prev.map((m) =>
        m.role === "image-assistant" && m.id === assistantMsgId ? { ...m, saveStatus: "dismissed" } : m,
      ),
    );
  }

  // A popular topic was clicked -> send its question.
  useEffect(() => {
    if (preset) {
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      void send(preset.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading]);

  return (
    <section
      ref={sectionRef}
      onDragEnter={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          dragDepthRef.current += 1;
          setDraggingFile(true);
        }
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
        }
      }}
      onDragLeave={() => {
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) setDraggingFile(false);
      }}
      onDrop={(e) => {
        dragDepthRef.current = 0;
        setDraggingFile(false);
        const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith("image/"));
        if (file) {
          e.preventDefault();
          void attachImageFile(file);
        }
      }}
      className={`relative flex h-[54vh] min-h-[380px] max-h-[680px] min-w-0 flex-col rounded-2xl border border-border bg-card shadow-[0_8px_30px_rgb(15,23,42,0.06)] transition-shadow ${className ?? ""}`}
    >
      {/* Full-Chat Drop Overlay */}
      {draggingFile && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-primary bg-background/90 backdrop-blur-xs">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            <ImagePlus className="h-6 w-6" />
          </span>
          <p className="font-serif text-base font-bold text-foreground">Пуштете ја сликата тука</p>
          <p className="text-xs text-muted-foreground">CivicAI ќе ја види сликата и ќе одговори</p>
        </div>
      )}

      <div className="border-b border-border/80 px-5 py-3.5">
        <h2 className="font-serif text-base font-semibold tracking-tight text-foreground">Разговор со CivicAI</h2>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {emptyHint ?? "Напишете прашање на македонски, на пример: „Кои документи ми требаат за лична карта?“"}
          </p>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={m.id || i} className="ml-auto flex w-fit max-w-[85%] flex-col items-end gap-2">
              {m.imageDataUrl && (
                <div className="relative overflow-hidden rounded-2xl border border-border bg-muted shadow-xs">
                  <img
                    src={m.imageDataUrl}
                    alt={m.imageName || "Прикачена слика"}
                    className="max-h-56 w-auto max-w-[260px] object-contain"
                  />
                  {extractingUserMsgId === m.id && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/55 text-white backdrop-blur-[2px]">
                      <Loader2 className="h-6 w-6 animate-spin text-emerald-300" />
                      <span className="animate-pulse px-2 text-center text-[11px] font-semibold">
                        Ги извлекувам податоците…
                      </span>
                    </div>
                  )}
                </div>
              )}
              {m.text && (
                <div className="rounded-2xl rounded-br-sm bg-primary px-4 py-2 text-primary-foreground">
                  {m.text}
                </div>
              )}
            </div>
          ) : m.role === "image-assistant" ? (
            <div key={m.id} className="space-y-3">
              <div className="flex items-start gap-2">
                <p className="flex-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {m.answer}
                </p>
                <TtsSpeakButton text={m.answer} />
              </div>

              {m.saveStatus === "pending" && (
                <div className="rounded-2xl border border-primary/25 bg-accent/25 p-3.5 text-xs shadow-xs">
                  <p className="font-semibold text-foreground">
                    Дали сакате да ги зачувам податоците од сликата на вашиот профил?
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      className="h-7 rounded-full px-4 text-xs"
                      onClick={() =>
                        void handleSaveImageProfile(m.id, m.userMsgId, m.extractedFields)
                      }
                    >
                      Да
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 rounded-full px-3 text-xs"
                      onClick={() => handleDismissImageProfile(m.id)}
                    >
                      Не
                    </Button>
                  </div>
                </div>
              )}

              {m.saveStatus === "extracting" && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse text-primary" />
                  <span>Ги извлекувам и зачувувам податоците од сликата…</span>
                </div>
              )}

              {m.saveStatus === "saved" && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Ги извлеков и зачував вашите податоци на профилот.</span>
                  <button
                    type="button"
                    onClick={() => setProfileDialogOpen(true)}
                    className="cursor-pointer font-semibold text-primary underline"
                  >
                    Види ги додадените податоци
                  </button>
                </div>
              )}
            </div>
          ) : m.role === "error" ? (
            <div
              key={i}
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive"
            >
              {m.text}
            </div>
          ) : (
            <AnswerCard key={i} answer={m.answer} onLifeEvent={onLifeEvent} />
          ),
        )}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Ги пребарувам изворите…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <ProfileSavePrompt latestRawMessage={latestRawMessage} profileUpdates={profileUpdates} />
      <PrivacyShieldBadge text={input} />
      {multimodalError && (
        <p role="alert" className="px-3 py-1.5 text-xs text-destructive">
          {multimodalError}
        </p>
      )}

      {/* Pending Attached Image Preview above Input */}
      {pendingImage && (
        <div className="mx-3 mb-1 flex items-center gap-2.5 rounded-xl border border-border bg-muted/40 p-2">
          <img
            src={pendingImage.dataUrl}
            alt={pendingImage.name}
            className="h-12 w-12 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">{pendingImage.name}</p>
            <p className="text-[11px] text-muted-foreground">
              Напишете прашање или притиснете Испрати
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0"
            aria-label="Отстрани слика"
            onClick={() => setPendingImage(null)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      <form
        className="flex items-end gap-2 border-t border-border p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <DirectMediaControls
          disabled={loading}
          onError={setMultimodalError}
          onImageSelected={(img) => {
            setPendingImage(img);
            inputRef.current?.focus();
          }}
          onTextRecognized={(recognized) => {
            setInput((prev) => (prev.trim() ? `${prev.trim()} ${recognized}` : recognized));
            inputRef.current?.focus();
          }}
        />
        <Textarea
          ref={inputRef}
          autoFocus
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
          }}
          onPaste={(e) => {
            const imageFile = Array.from(e.clipboardData?.files ?? []).find((f) =>
              f.type.startsWith("image/"),
            );
            if (imageFile) {
              e.preventDefault();
              void attachImageFile(imageFile);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send(input);
            }
          }}
          placeholder={
            pendingImage
              ? "Прашајте за сликата или Испрати…"
              : (placeholder ?? "Поставете прашање за државни услуги…")
          }
          className="min-h-[48px] max-h-[180px] resize-none overflow-y-auto bg-background"
          rows={1}
        />
        <Button
          type="submit"
          size="icon"
          className="h-12 w-12 shrink-0"
          disabled={loading || (!input.trim() && !pendingImage)}
          aria-label="Испрати"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </section>
  );
}

// One AI answer, split into clear sections.
function AnswerCard({
  answer,
  onLifeEvent,
}: {
  answer: CivicAnswer;
  onLifeEvent: ((id: LifeEventId) => void) | undefined;
}) {
  const suggestedEvent = getLifeEvent(answer.suggested_life_event_id);
  return (
    <div className="space-y-4">
      <VerificationBadge
        status={answer.verification_status}
        issues={answer.verification_issues}
      />
      <div className="flex items-start gap-2">
        <p className="flex-1 font-medium">{answer.summary}</p>
        <TtsSpeakButton text={[answer.summary, answer.explanation].filter(Boolean).join("\n")} />
      </div>
      {answer.explanation && (
        <p className="text-sm leading-relaxed text-foreground/85">{answer.explanation}</p>
      )}
      <Section icon={FileText} title="Потребни документи" items={answer.required_documents} />
      <Section icon={CheckCircle2} title="Услови" items={answer.eligibility} />
      <Section icon={ListOrdered} title="Чекори" items={answer.steps} ordered />
      {suggestedEvent && onLifeEvent && (
        <Button
          variant="outline"
          onClick={() => onLifeEvent(suggestedEvent.id)}
          className="h-auto min-h-14 w-full justify-between gap-3 whitespace-normal border-primary/30 bg-accent/20 p-3 text-left"
        >
          <span>
            <span className="block text-xs text-muted-foreground">{suggestedEvent.title}</span>
            <span className="mt-1 block">Започни воден процес за овој животен настан</span>
          </span>
          <ArrowRight className="shrink-0 text-primary" />
        </Button>
      )}
      {answer.sources.length > 0 && (
        <div className="rounded-lg bg-muted p-3">
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <BookOpen className="h-3.5 w-3.5" /> Извори
          </div>
          <ul className="space-y-1 text-sm">
            {answer.sources.map((s) => (
              <li key={s.number}>
                [{s.number}] {s.title} —{" "}
                <a
                  href={s.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline"
                >
                  {s.source_name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  items,
  ordered,
}: {
  icon: typeof FileText;
  title: string;
  items: string[];
  ordered?: boolean;
}) {
  if (items.length === 0) return null;
  const List = ordered ? "ol" : "ul";
  return (
    <div>
      <div className="mb-1 flex items-center gap-2 text-sm font-semibold">
        <Icon className="h-4 w-4 text-primary" /> {title}
      </div>
      <List className={`${ordered ? "list-decimal" : "list-disc"} space-y-1 pl-6 text-sm`}>
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </List>
    </div>
  );
}
