import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Loader2, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { transcribeVoiceAI } from "@/lib/civic-ai.functions";

export function readImageFileAsDataUrl(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
    return Promise.reject(new Error("Поддржани се PNG, JPG и WEBP слики."));
  }
  if (file.size > 3_800_000) {
    return Promise.reject(new Error("Сликата е преголема (максимум 3.8 MB)."));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Не успеа вчитувањето на сликата."));
    reader.readAsDataURL(file);
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Не успеа читањето на аудио снимката."));
    reader.readAsDataURL(blob);
  });
}

/**
 * Reusable Macedonian Voice-In button powered by MediaRecorder + Gemini `gemini-transcribe-1` (`v1beta`).
 * Works in any modern browser without localhost:8000 Python sidecar.
 */
export function VoiceMicButton({
  disabled,
  compact = false,
  onTextRecognized,
  onError,
}: {
  disabled?: boolean | undefined;
  compact?: boolean | undefined;
  onTextRecognized: (text: string) => void;
  onError?: ((message: string | null) => void) | undefined;
}) {
  const transcribe = useServerFn(transcribeVoiceAI);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function toggleRecording() {
    onError?.(null);
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }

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

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        if (blob.size === 0) return;

        setBusy(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const res = await transcribe({ data: { audioBase64, mimeType } });
          if (res.text.trim()) onTextRecognized(res.text.trim());
        } catch (err) {
          onError?.(err instanceof Error ? err.message : "Не успеа препознавањето на говорот.");
        } finally {
          setBusy(false);
        }
      };

      recorder.start();
      setRecording(true);
    } catch {
      onError?.("Нема пристап до микрофонот. Дозволете микрофон во прелистувачот.");
    }
  }

  return (
    <Button
      type="button"
      variant={recording ? "destructive" : compact ? "ghost" : "outline"}
      size="icon"
      className={compact ? "h-8 w-8 shrink-0 cursor-pointer rounded-full" : "h-12 w-12 shrink-0 cursor-pointer"}
      disabled={Boolean(disabled) || busy}
      onClick={() => void toggleRecording()}
      aria-label={recording ? "Стопирај снимање" : "Гласовно прашање"}
      title={recording ? "Стопирај снимање" : "Гласовно прашање (македонски)"}
    >
      {busy ? (
        <Loader2 className={compact ? "h-3.5 w-3.5 animate-spin" : "h-4 w-4 animate-spin"} />
      ) : recording ? (
        <Square className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      ) : (
        <Mic className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      )}
    </Button>
  );
}

/**
 * Direct no-Python Image & Voice controls for Chat.
 */
export function DirectMediaControls({
  disabled,
  onImageSelected,
  onTextRecognized,
  onError,
}: {
  disabled?: boolean | undefined;
  onImageSelected: (image: { dataUrl: string; name: string }) => void;
  onTextRecognized: (text: string) => void;
  onError?: ((message: string | null) => void) | undefined;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    onError?.(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      onImageSelected({ dataUrl, name: file.name });
    } catch (err) {
      onError?.(err instanceof Error ? err.message : "Не успеа вчитувањето на сликата.");
    }
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => void handleFileChange(e)}
        aria-label="Прикачи слика"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-12 w-12 shrink-0 cursor-pointer"
        disabled={Boolean(disabled)}
        onClick={() => fileInputRef.current?.click()}
        aria-label="Прикачи слика"
        title="Прикачи слика во разговорот"
      >
        <ImagePlus className="h-4 w-4" />
      </Button>
      <VoiceMicButton
        disabled={disabled}
        onTextRecognized={onTextRecognized}
        onError={onError}
      />
    </>
  );
}
