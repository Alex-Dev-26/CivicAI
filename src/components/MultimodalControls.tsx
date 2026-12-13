import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Loader2, Mic, Pause, Play, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { speakMacedonianAI } from "@/lib/civic-ai.functions";
import {
  checkMultimodalHealth,
  extractDocumentText,
  synthesizeSpeech,
  transcribeVoice,
} from "@/lib/multimodal-client";

const MK_TO_PHONETIC_LATIN: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", ѓ: "gj", е: "e", ж: "zh", з: "z", ѕ: "dz",
  и: "i", ј: "j", к: "k", л: "l", љ: "lj", м: "m", н: "n", њ: "nj", о: "o", п: "p",
  р: "r", с: "s", т: "t", ќ: "kj", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", џ: "dj", ш: "sh",
};

function transliterateMacedonian(input: string): string {
  return input.replace(/[а-шѓќѕљњџјА-ШЃЌЅЉЊЏЈ]/g, (ch) => {
    const lower = ch.toLowerCase();
    return MK_TO_PHONETIC_LATIN[lower] ?? ch;
  });
}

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

/** Reads an assistant answer aloud via sidecar TTS, Gemini Macedonian TTS, or browser speech, with pause/resume. */
export function TtsSpeakButton({ text, disabled }: { text: string; disabled?: boolean }) {
  const speakAI = useServerFn(speakMacedonianAI);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<"idle" | "playing" | "paused">("idle");
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const usingSpeechRef = useRef(false);

  function cleanupAudio() {
    audioRef.current?.pause();
    if (urlRef.current?.startsWith("blob:")) URL.revokeObjectURL(urlRef.current);
    audioRef.current = null;
    urlRef.current = null;
    usingSpeechRef.current = false;
  }

  useEffect(() => {
    return () => {
      cleanupAudio();
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    cleanupAudio();
    setStatus("idle");
    return () => {
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    };
  }, [text]);

  function attachAudio(src: string) {
    const audio = new Audio(src);
    audio.onended = () => setStatus("idle");
    audio.onerror = () => {
      setStatus("idle");
      setError("Не успеа репродукцијата на аудио.");
    };
    urlRef.current = src;
    audioRef.current = audio;
    usingSpeechRef.current = false;
    return audio;
  }

  function browserSpeech() {
    if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return false;
    const voices = speechSynthesis.getVoices();
    const mkVoice = voices.find((v) => /^mk(?:-|$)/i.test(v.lang));
    const slavicVoice = voices.find((v) => /^(sr|hr|bg|sl|ru)/i.test(v.lang));
    const voice = mkVoice ?? slavicVoice ?? voices[0];
    const spokenText =
      mkVoice || slavicVoice
        ? text.slice(0, 2000)
        : transliterateMacedonian(text.slice(0, 2000));

    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(spokenText);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = "mk-MK";
    }
    utterance.onend = () => {
      usingSpeechRef.current = false;
      setStatus("idle");
    };
    utterance.onerror = () => {
      usingSpeechRef.current = false;
      setStatus("idle");
      setError("Не успеа читањето во прелистувачот.");
    };
    usingSpeechRef.current = true;
    setStatus("playing");
    speechSynthesis.speak(utterance);
    return true;
  }

  async function toggleSpeak() {
    if (busy) return;
    setError(null);

    if (status === "playing") {
      if (audioRef.current) {
        audioRef.current.pause();
      } else if (usingSpeechRef.current && typeof speechSynthesis !== "undefined") {
        speechSynthesis.pause?.();
      }
      setStatus("paused");
      return;
    }

    if (status === "paused") {
      if (audioRef.current) {
        try {
          await audioRef.current.play();
          setStatus("playing");
        } catch {
          setStatus("idle");
          setError("Не успеа репродукцијата на аудио.");
        }
        return;
      }
      if (usingSpeechRef.current && typeof speechSynthesis !== "undefined") {
        speechSynthesis.resume?.();
        setStatus("playing");
        return;
      }
    }

    if (audioRef.current && urlRef.current) {
      try {
        audioRef.current.currentTime = 0;
        await audioRef.current.play();
        setStatus("playing");
      } catch {
        setStatus("idle");
        setError("Не успеа репродукцијата на аудио.");
      }
      return;
    }

    setBusy(true);
    try {
      const health = await checkMultimodalHealth();
      if (health && health.mode !== "local" && health.capabilities.includes("tts")) {
        const blob = await synthesizeSpeech(text.slice(0, 2000));
        const audio = attachAudio(URL.createObjectURL(blob));
        await audio.play();
        setStatus("playing");
        return;
      }
      if (typeof speechSynthesis !== "undefined") {
        const hasMk = speechSynthesis.getVoices().some((v) => /^mk(?:-|$)/i.test(v.lang));
        if (hasMk && browserSpeech()) return;
      }
      const res = await speakAI({ data: { text: text.slice(0, 2000) } });
      const audio = attachAudio(res.audioDataUrl);
      await audio.play();
      setStatus("playing");
    } catch {
      if (!browserSpeech()) {
        setStatus("idle");
        setError("TTS не е достапен.");
      }
    } finally {
      setBusy(false);
    }
  }

  const label = busy
    ? "Се вчитува глас…"
    : status === "playing"
      ? "Паузирај читање"
      : status === "paused"
        ? "Продолжи читање"
        : "Прочитај наглас";

  return (
    <span className="inline-flex items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0"
        disabled={disabled || busy || !text.trim()}
        onClick={() => void toggleSpeak()}
        aria-label={label}
        title={label}
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : status === "playing" ? (
          <Pause className="h-4 w-4" />
        ) : status === "paused" ? (
          <Play className="h-4 w-4" />
        ) : (
          <Volume2 className="h-4 w-4" />
        )}
      </Button>
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}
