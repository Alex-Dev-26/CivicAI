import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BusinessDocumentStudio } from "@/components/BusinessDocumentStudio";
import { OfficialBusinessFormPaper } from "@/components/OfficialBusinessForms";
import { compileRequiredBusinessDocuments } from "@/lib/business-documents";
import { updateDocumentChoice } from "@/lib/document-controls";
import type { CitizenProfileData } from "@/lib/citizen-profile";

vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn, createServerFn: () => ({ inputValidator: () => ({ handler: () => vi.fn() }), handler: () => vi.fn() }) }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const config = { entityType: "dooel" as const, sector: "bakery-food" as const, includeVat: true };
describe("Studio editing rules", () => {
  it.each([ ["po-auth-founder", "po-auth-agent"], ["po-type-dooel", "po-type-doo"], ["po-type-dooel", "po-type-pdoo"], ["ddv-voluntary", "ddv-mandatory"] ])("selects only one option in %s / %s", (first, second) => {
    expect(updateDocumentChoice({ [first]: true }, second, true)).toEqual({
      [first]: false,
      [second]: true,
      ...(first.startsWith("po-type-")
        ? {
            "po-type-tp": false,
            "po-type-doo": second === "po-type-doo",
            "po-type-pdoo": second === "po-type-pdoo",
            "po-type-ad": false,
            "po-type-jtd": false,
            "po-type-kd": false,
            "po-type-branch": false,
            "po-type-other": false,
          }
        : {}),
    });
  });
  it("fills all 13 digits by paste, advances typing and navigates back without shifting cells", () => {
    const doc = compileRequiredBusinessDocuments(config)[0]!;
    let latest = "";
    function Form() { const [values, setValues] = useState<Partial<CitizenProfileData>>({}); return <OfficialBusinessFormPaper doc={doc} entityType="dooel" values={values} previewValues={{}} recentlyFilledKeys={new Set()} dateStr="11.12.2026" onFieldChange={(key, value) => { latest = value; setValues((prev) => ({ ...prev, [key]: value })); }} />; }
    render(<Form />);
    const group = screen.getByRole("group", { name: "ЕМБГ на подносител" });
    const first = within(group).getByLabelText("ЕМБГ на подносител — цифра 1");
    fireEvent.paste(first, { clipboardData: { getData: () => "1205994450019" } });
    expect(latest).toBe("1205994450019");
    const last = within(group).getByLabelText("ЕМБГ на подносител — цифра 13");
    expect(last).toHaveFocus();
    fireEvent.keyDown(last, { key: "ArrowLeft" });
    expect(within(group).getByLabelText("ЕМБГ на подносител — цифра 12")).toHaveFocus();
    fireEvent.keyDown(first, { key: "Backspace" });
    expect(within(group).getByLabelText("ЕМБГ на подносител — цифра 2")).toHaveValue("2");
    fireEvent.change(first, { target: { value: "9" } });
    expect(within(group).getByLabelText("ЕМБГ на подносител — цифра 2")).toHaveFocus();
    expect(latest).toBe("9205994450019");
  });
  it("syncs entity changes through the packet and returns Back to the picker", async () => {
    const onClose = vi.fn();
    render(<QueryClientProvider client={new QueryClient()}><BusinessDocumentStudio skipStartPicker onClose={onClose} /></QueryClientProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Отвори веднаш →" }));
    fireEvent.click(screen.getByRole("radio", { name: "ДОО (2+ содружници)" }));
    expect(screen.getByRole("radio", { name: "ДООЕЛ (1 основач)" })).toHaveAttribute("aria-checked", "false");
    fireEvent.click(screen.getByRole("button", { name: "Следен документ" }));
    expect(screen.getByRole("button", { name: /Отвори документ 2: Договор за основање/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("ДОГОВОР ЗА ОСНОВАЊЕ")).toBeVisible();
    // Next is Text B (Изјава на основач чл. 29 и 32) with 2 pages (one per founder) under 1 thumbnail
    fireEvent.click(screen.getByRole("button", { name: "Следен документ" }));
    expect(screen.getByText("Основач 1 од 2")).toBeVisible();
    expect(screen.getByText("Основач 2 од 2")).toBeVisible();
    // Switch to ПДОО via Back -> picker table row and verify visible ПДОО placeholder note
    fireEvent.click(screen.getByRole("button", { name: "Назад" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "Започнување нов бизнис" })).toBeVisible());
    fireEvent.click(screen.getByText("ПДОО"));
    fireEvent.click(screen.getByRole("button", { name: /Компајлирај потребни документи/ }));
    fireEvent.click(screen.getByRole("button", { name: "Отвори веднаш →" }));
    fireEvent.click(screen.getByRole("button", { name: "Следен документ" }));
    expect(screen.getByRole("note")).toHaveTextContent(/Официјалниот текст за ПДОО не е доставен/);
    expect(onClose).not.toHaveBeenCalled();
  });
});