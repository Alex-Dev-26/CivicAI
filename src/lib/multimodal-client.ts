export interface MultimodalHealth {
  status: string;
  mode: string;
  capabilities: string[];
}

export interface OcrResult {
  text: string;
  confidence: number;
  engine: string;
}

export interface AsrResult {
  text: string;
  language: string;
  engine: string;
}

const DEFAULT_MULTIMODAL_URL = "http://localhost:8000";
const DEFAULT_TIMEOUT_MS = 15_000;

export function getMultimodalBaseUrl(): string {
  const configured = import.meta.env['VITE_MULTIMODAL_URL'] as string | undefined;
  return configured?.trim().replace(/\/+$/, "") || DEFAULT_MULTIMODAL_URL;
}

function resolveSignal(signal?: AbortSignal, timeoutMs = DEFAULT_TIMEOUT_MS): AbortSignal {
  if (!signal) return AbortSignal.timeout(timeoutMs);
  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]);
  }
  return signal;
}

async function parseErrorDetail(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body.detail === "string" && body.detail.trim()) {
      return body.detail.trim();
    }
  } catch {
    // Ignore non-JSON error bodies
  }
  return fallback;
}

export async function checkMultimodalHealth(signal?: AbortSignal): Promise<MultimodalHealth | null> {
  try {
    const response = await fetch(`${getMultimodalBaseUrl()}/health`, {
      method: "GET",
      signal: resolveSignal(signal, 3_000),
    });
    if (!response.ok) return null;
    return (await response.json()) as MultimodalHealth;
  } catch {
    return null;
  }
}

export async function extractDocumentText(file: File, signal?: AbortSignal): Promise<OcrResult> {
  const form = new FormData();
  form.append("file", file, file.name);

  let response: Response;
  try {
    response = await fetch(`${getMultimodalBaseUrl()}/ocr`, {
      method: "POST",
      body: form,
      signal: resolveSignal(signal),
    });
  } catch {
    throw new Error("Мултимодалниот сервис не е достапен. Проверете дали multimodal-service работи.");
  }

  if (!response.ok) {
    throw new Error(await parseErrorDetail(response, "Не успеа читањето на документот (OCR)."));
  }

  const data = (await response.json()) as OcrResult;
  if (!data.text?.trim()) {
    throw new Error("Не е пронајден читлив текст на документот.");
  }
  return { ...data, text: data.text.trim() };
}

export async function transcribeVoice(
  audio: Blob,
  filename = "voice.webm",
  signal?: AbortSignal,
): Promise<AsrResult> {
  const form = new FormData();
  form.append("file", audio, filename);

  let response: Response;
  try {
    response = await fetch(`${getMultimodalBaseUrl()}/asr`, {
      method: "POST",
      body: form,
      signal: resolveSignal(signal),
    });
  } catch {
    throw new Error("Мултимодалниот сервис не е достапен. Проверете дали multimodal-service работи.");
  }

  if (!response.ok) {
    throw new Error(await parseErrorDetail(response, "Не успеа препознавањето на говорот (ASR)."));
  }

  const data = (await response.json()) as AsrResult;
  if (!data.text?.trim()) {
    throw new Error("Не е препознаен говор. Обидете се повторно.");
  }
  return { ...data, text: data.text.trim() };
}

export async function synthesizeSpeech(text: string, signal?: AbortSignal): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(`${getMultimodalBaseUrl()}/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: resolveSignal(signal),
    });
  } catch {
    throw new Error("Мултимодалниот сервис не е достапен. Проверете дали multimodal-service работи.");
  }

  if (!response.ok) {
    throw new Error(await parseErrorDetail(response, "Не успеа генерирањето на говор (TTS)."));
  }

  return response.blob();
}
