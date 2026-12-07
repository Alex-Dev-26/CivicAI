import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { extractDocumentText, transcribeVoice } from "@/lib/multimodal-client";

export function MultimodalControls({
  disabled,
  onTextRecognized,
  onError,
}: {
  disabled?: boolean;
  onTextRecognized: (text: string) => void;
  onError?: (message: string | null) => void;
}) {
  const [busy, setBusy] = useState<"ocr" | "asr" | null>(null);
  const [recording, setRecording] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    onError?.(null);
    setBusy("ocr");
    try {
      const result = await extractDocumentText(file);
      onTextRecognized(result.text);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : "Не успеа читањето на документот.");
    } finally {
      setBusy(null);
    }
  }

  async function toggleRecording() {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }

    onError?.(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      onError?.("Вашиот прелистувач не поддржува снимање звук.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        const mimeType = recorder.mimeType || "audio/webm";
        const ext = mimeType.includes("ogg") ? "ogg" : mimeType.includes("mp4") ? "m4a" : "webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];

        if (blob.size === 0) return;
        setBusy("asr");
        try {
          const result = await transcribeVoice(blob, `voice.${ext}`);
          onTextRecognized(result.text);
        } catch (err) {
          onError?.(err instanceof Error ? err.message : "Не успеа препознавањето на говорот.");
        } finally {
          setBusy(null);
        }
      };

      recorder.start();
      setRecording(true);
    } catch {
      onError?.("Нема пристап до микрофонот. Проверете ги дозволите во прелистувачот.");
    }
  }

  const controlsDisabled = Boolean(disabled) || busy !== null;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,.pdf,image/*,application/pdf"
        className="hidden"
        onChange={handleFileChange}
        aria-label="Прикачи документ за OCR"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-12 w-12 shrink-0"
        disabled={controlsDisabled || recording}
        onClick={() => fileInputRef.current?.click()}
        aria-label="Скенирај документ (OCR)"
        title="Скенирај документ (OCR)"
      >
        {busy === "ocr" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
      </Button>
      <Button
        type="button"
        variant={recording ? "destructive" : "outline"}
        size="icon"
        className="h-12 w-12 shrink-0"
        disabled={controlsDisabled}
        onClick={() => void toggleRecording()}
        aria-label={recording ? "Стопирај снимање" : "Гласовно прашање"}
        title={recording ? "Стопирај снимање" : "Гласовно прашање"}
      >
        {busy === "asr" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : recording ? (
          <Square className="h-4 w-4" />
        ) : (
          <Mic className="h-4 w-4" />
        )}
      </Button>
    </>
  );
}
