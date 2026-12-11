import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Mic, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  checkMultimodalHealth,
  extractDocumentText,
  synthesizeSpeech,
  transcribeVoice,
} from "@/lib/multimodal-client";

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
  // null = health check not finished yet; false = sidecar offline, controls stay disabled.
  const [online, setOnline] = useState<boolean | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    let cancelled = false;
    void checkMultimodalHealth().then((health) => {
      if (!cancelled) setOnline(health !== null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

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

  const controlsDisabled = Boolean(disabled) || busy !== null || online === false;
  const offlineTitle = online === false ? "Мултимодалниот сервис не работи" : undefined;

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
        title={offlineTitle ?? "Скенирај документ (OCR)"}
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
        title={offlineTitle ?? (recording ? "Стопирај снимање" : "Гласовно прашање")}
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

/** Reads an assistant answer aloud via the sidecar TTS endpoint (POST /tts). */
export function TtsSpeakButton({ text, disabled }: { text: string; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  useEffect(() => {
    audioRef.current?.pause();
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    audioRef.current = null; urlRef.current = null;
    return () => { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); };
  }, [text]);

  function browserSpeech() {
    if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return false;
    const voice = speechSynthesis.getVoices().find((v) => /^mk(?:-|$)/i.test(v.lang));
    if (!voice) return false;
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 2000));
    utterance.voice = voice; utterance.lang = voice.lang;
    utterance.onerror = () => setError("Не успеа читањето во прелистувачот.");
    speechSynthesis.speak(utterance); return true;
  }

  async function speak() {
    if (busy) return;
    setError(null);
    if (audioRef.current && urlRef.current) {
      await audioRef.current.play().catch(() => setError("Не успеа репродукцијата на аудио."));
      return;
    }
    setBusy(true);
    try {
      const health = await checkMultimodalHealth();
      if (!health || health.mode === "local" || !health.capabilities.includes("tts")) throw new Error("No speech service");
      const blob = await synthesizeSpeech(text.slice(0, 2000));
      urlRef.current = URL.createObjectURL(blob);
      audioRef.current = new Audio(urlRef.current);
      await audioRef.current.play();
    } catch {
      if (!browserSpeech()) setError("TTS не е достапен. Нема македонски глас во прелистувачот; вклучете го гласовниот сервис.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0"
        disabled={disabled || busy || !text.trim()}
        onClick={() => void speak()}
        aria-label="Прочитај наглас"
        title="Прочитај наглас"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
      </Button>
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}
