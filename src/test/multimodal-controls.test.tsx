import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MultimodalControls, TtsSpeakButton } from "@/components/MultimodalControls";

const mocks = vi.hoisted(() => ({
  checkMultimodalHealth: vi.fn(),
  extractDocumentText: vi.fn(),
  transcribeVoice: vi.fn(),
  synthesizeSpeech: vi.fn(),
}));

vi.mock("@/lib/multimodal-client", () => ({
  checkMultimodalHealth: mocks.checkMultimodalHealth,
  extractDocumentText: mocks.extractDocumentText,
  transcribeVoice: mocks.transcribeVoice,
  synthesizeSpeech: mocks.synthesizeSpeech,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("MultimodalControls health gate", () => {
  it("disables OCR and mic buttons when the sidecar is offline", async () => {
    mocks.checkMultimodalHealth.mockResolvedValue(null);
    render(<MultimodalControls onTextRecognized={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Скенирај документ/ })).toBeDisabled();
    });
    expect(screen.getByRole("button", { name: /Гласовно прашање/ })).toBeDisabled();
  });

  it("keeps buttons enabled when the sidecar reports healthy", async () => {
    mocks.checkMultimodalHealth.mockResolvedValue({
      status: "ok",
      mode: "mock",
      capabilities: ["ocr", "asr", "tts"],
    });
    render(<MultimodalControls onTextRecognized={vi.fn()} />);

    await waitFor(() => {
      expect(mocks.checkMultimodalHealth).toHaveBeenCalled();
    });
    expect(screen.getByRole("button", { name: /Скенирај документ/ })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: /Гласовно прашање/ })).not.toBeDisabled();
  });
});

describe("TtsSpeakButton", () => {
  it("requests speech for the answer text and plays the returned audio", async () => {
    mocks.checkMultimodalHealth.mockResolvedValue({ status: "ok", mode: "mock", capabilities: ["tts"] });
    mocks.synthesizeSpeech.mockResolvedValue(new Blob(["audio"], { type: "audio/wav" }));
    const play = vi.fn().mockResolvedValue(undefined);
    class FakeAudio {
      play = play;
      pause = vi.fn();
    }
    vi.stubGlobal("Audio", FakeAudio);
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:fake-tts"),
    });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });

    render(<TtsSpeakButton text="Здраво, ова е одговор." />);
    fireEvent.click(screen.getByRole("button", { name: /Прочитај наглас/ }));

    await waitFor(() => {
      expect(mocks.synthesizeSpeech).toHaveBeenCalledWith("Здраво, ова е одговор.");
    });
    await waitFor(() => {
      expect(play).toHaveBeenCalledTimes(1);
    });
  });

  it("shows an error when TTS is unavailable", async () => {
    mocks.checkMultimodalHealth.mockResolvedValue(null);
    mocks.synthesizeSpeech.mockRejectedValue(new Error("Мултимодалниот сервис не е достапен."));
    render(<TtsSpeakButton text="Здраво" />);
    fireEvent.click(screen.getByRole("button", { name: /Прочитај наглас/ }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("TTS не е достапен.");
    });
  });
});

describe("Macedonian browser voice fallback", () => {
  it("uses a Macedonian voice when the sidecar is offline instead of playing local silence", async () => {
    mocks.checkMultimodalHealth.mockResolvedValue({ status: "ok", mode: "local", capabilities: ["tts"] });
    mocks.synthesizeSpeech.mockClear();
    const speak = vi.fn();
    const voice = { lang: "mk-MK", name: "Test Macedonian" };
    vi.stubGlobal("speechSynthesis", { getVoices: () => [voice], speak, cancel: vi.fn() });
    vi.stubGlobal("SpeechSynthesisUtterance", class { voice: unknown; lang = ""; constructor(public text: string) {} });
    render(<TtsSpeakButton text="Здраво" />);
    fireEvent.click(screen.getByRole("button", { name: "Прочитај наглас" }));
    await waitFor(() => expect(speak).toHaveBeenCalledWith(expect.objectContaining({ text: "Здраво", voice, lang: "mk-MK" })));
    expect(mocks.synthesizeSpeech).not.toHaveBeenCalled();
  });
});
