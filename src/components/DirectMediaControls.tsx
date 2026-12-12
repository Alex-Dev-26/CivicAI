import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function createSpeechRecognition(): BrowserSpeechRecognition | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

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

/**
 * Direct no-Python Image & Voice controls for Chat:
 * - Image upload attaches the image into chat so the Vision AI can look at it directly.
 * - Voice input uses native browser Web Speech API (`mk-MK`) with zero sidecar required.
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
  const [recording, setRecording] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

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

  function toggleVoice() {
    onError?.(null);
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }

    const rec = createSpeechRecognition();
    if (!rec) {
      onError?.("Вашиот прелистувач не поддржува гласовен внес (користете Chrome или Edge).");
      return;
    }

    rec.lang = "mk-MK";
    rec.interimResults = false;
    rec.continuous = false;

    rec.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const transcript = event.results[i]?.[0]?.transcript?.trim();
        if (transcript) parts.push(transcript);
      }
      if (parts.length > 0) {
        onTextRecognized(parts.join(" "));
      }
    };

    rec.onerror = (event) => {
      setRecording(false);
      if (event.error === "not-allowed") {
        onError?.("Нема пристап до микрофонот. Дозволете микрофон во прелистувачот.");
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        onError?.("Не успеа препознавањето на говорот. Обидете се повторно.");
      }
    };

    rec.onend = () => {
      setRecording(false);
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setRecording(true);
    } catch {
      setRecording(false);
      onError?.("Не можев да го стартувам микрофонот.");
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
        className="h-12 w-12 shrink-0 cursor-pointer rounded-full"
        disabled={Boolean(disabled) || recording}
        onClick={() => fileInputRef.current?.click()}
        aria-label="Прикачи слика"
        title="Прикачи слика во разговорот"
      >
        <ImagePlus className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant={recording ? "destructive" : "outline"}
        size="icon"
        className="h-12 w-12 shrink-0 cursor-pointer rounded-full"
        disabled={Boolean(disabled)}
        onClick={toggleVoice}
        aria-label={recording ? "Стопирај снимање" : "Гласовно прашање"}
        title={recording ? "Стопирај снимање" : "Гласовно прашање (македонски)"}
      >
        {recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
      </Button>
    </>
  );
}
