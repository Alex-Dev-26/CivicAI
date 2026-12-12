import { afterEach, describe, expect, it, vi } from "vitest";
import {
  checkMultimodalHealth,
  extractDocumentText,
  synthesizeSpeech,
  transcribeVoice,
} from "@/lib/multimodal-client";

describe("multimodal-client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("extractDocumentText sends FormData to /ocr and trims recognized text", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          text: "  Барање за лична карта  ",
          confidence: 0.97,
          engine: "paddleocr-mock",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const file = new File(["fake-png"], "doc.png", { type: "image/png" });
    const result = await extractDocumentText(file);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call = fetchMock.mock.calls[0];
    if (!call) throw new Error("Expected an OCR request");
    const [url, init] = call;
    expect(String(url)).toMatch(/\/ocr$/);
    expect(init?.method).toBe("POST");
    expect(init?.body).toBeInstanceOf(FormData);
    expect(result.text).toBe("Барање за лична карта");
    expect(result.engine).toBe("paddleocr-mock");
  });

  it("transcribeVoice sends FormData to /asr and returns transcript", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          text: "Како да пријавам новороденче?",
          language: "mk",
          engine: "whisper-mock",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const blob = new Blob(["audio-bytes"], { type: "audio/webm" });
    const result = await transcribeVoice(blob);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call = fetchMock.mock.calls[0];
    if (!call) throw new Error("Expected a transcription request");
    const [url, init] = call;
    expect(String(url)).toMatch(/\/asr$/);
    expect(init?.method).toBe("POST");
    expect(result.text).toBe("Како да пријавам новороденче?");
    expect(result.language).toBe("mk");
  });

  it("surfaces backend Macedonian detail message on HTTP error", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ detail: "Неподдржан формат за документ." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const file = new File(["bad"], "bad.exe", { type: "application/octet-stream" });
    await expect(extractDocumentText(file)).rejects.toThrow("Неподдржан формат за документ.");
  });

  it("checkMultimodalHealth returns null when sidecar is offline", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ECONNREFUSED"));
    const health = await checkMultimodalHealth();
    expect(health).toBeNull();
  });

  it("synthesizeSpeech posts text to /tts and returns audio Blob", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(new Uint8Array([82, 73, 70, 70]), {
        status: 200,
        headers: { "Content-Type": "audio/wav" },
      }),
    );

    const audio = await synthesizeSpeech("Здраво");
    expect(audio.type).toBe("audio/wav");
    expect(audio.size).toBe(4);
  });
});
