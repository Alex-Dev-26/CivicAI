import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LifeEventWorkspace } from "@/components/LifeEventWorkspace";
import { getLifeEvent } from "@/lib/life-events";

afterEach(cleanup);
// jsdom has no layout observer; actual layout is checked in Chromium.
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.spyOn(window, "scrollTo").mockImplementation(() => {});
describe("Citizen workspace state", () => {
  it("clears wallet, progress, confirmation and generated forms together", () => {
    const event = getLifeEvent("licni-dokumenti");
    render(<LifeEventWorkspace event={event} onClose={vi.fn()} />);
    for (const [label, value] of [["Име и презиме", "Тест Граѓанин"], ["ЕМБГ", "0101000456789"], ["Адреса на живеење", "Тест 1"], ["Општина", "Скопје"], ["Телефон", "070123456"]]) {
      if (!label || !value) throw new Error("Missing test field");
      fireEvent.change(screen.getByLabelText(label, { exact: false, selector: "input" }), { target: { value } });
    }
    fireEvent.click(screen.getByRole("checkbox", { name: /Ги проверив/ }));
    fireEvent.click(screen.getByRole("button", { name: /Пополни ги сите/ }));
    expect(screen.getByRole("button", { name: /Преземи пакет/ })).toBeDefined();
    fireEvent.click(screen.getByRole("checkbox", { name: /Завршено: Редовна замена на лична карта/ }));
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: /Избриши податоци/ }));
    expect(screen.getByLabelText("Име и презиме", { exact: false, selector: "input" })).toHaveValue("");
    expect(screen.getByLabelText("ЕМБГ", { exact: false, selector: "input" })).toHaveValue("");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
    expect(screen.queryByRole("button", { name: /Преземи пакет/ })).toBeNull();
    expect(screen.getByRole("checkbox", { name: /Ги проверив/ })).not.toBeChecked();
  });

  it("invalidates generated forms and confirmation when wallet values change", () => {
    render(<LifeEventWorkspace event={getLifeEvent("licni-dokumenti")} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("checkbox", { name: /Ги проверив/ }));
    fireEvent.change(screen.getByLabelText("Име и презиме", { exact: false, selector: "input" }), { target: { value: "Друго име" } });
    expect(screen.getByRole("checkbox", { name: /Ги проверив/ })).not.toBeChecked();
  });

  it("supports start picker opt-in VAT, sketch studio arrows, 2/5 indicator, borderless inputs, checkboxes, and split fill/clear pill", () => {
    render(<QueryClientProvider client={new QueryClient()}><LifeEventWorkspace event={getLifeEvent("nov-biznis")} onClose={vi.fn()} /></QueryClientProvider>);

    // 1. Start Picker: VAT (ДДВ-01) is opt-in (off by default); agree to include ДДВ-01
    expect(screen.getByLabelText("Што претставува секој вид на бизнис?")).toBeDefined();
    const vatYesBtn = screen.getByRole("button", { name: /Да — вклучи пријава за ДДВ/ });
    expect(vatYesBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(vatYesBtn);
    expect(vatYesBtn).toHaveAttribute("aria-pressed", "true");

    // Compile documents and skip 1.1s interstitial
    fireEvent.click(screen.getByRole("button", { name: /Компајлирај потребни документи/ }));
    expect(screen.getByText(/Се компајлираат сите потребни документи/)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /Отвори веднаш/ }));

    // 2. Document 1 active in header sketches, title outside A4, and bare "1/5" widget on the right
    expect(
      screen.getByRole("button", { name: /Отвори документ 1: Образец ПО/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("1/5")).toBeDefined();
    expect(
      screen.getByRole("heading", { name: /Пријава за основање \(ДООЕЛ\) \(Образец ПО\)/ }),
    ).toBeDefined();

    // 3. Borderless caret-only input with ellipsis truncation class & real clickable checkboxes
    const lastNameInput = screen.getByRole("textbox", { name: "Презиме на подносител" });
    expect(lastNameInput.className).toContain("truncate");
    expect(lastNameInput.className).toContain("border-0");
    fireEvent.change(lastNameInput, { target: { value: "Стојановски" } });
    expect(lastNameInput).toHaveValue("Стојановски");

    const agentCheckbox = screen.getByRole("radio", { name: /Регистрационен агент/ });
    expect(agentCheckbox).toHaveAttribute("aria-checked", "false");
    fireEvent.click(agentCheckbox);
    expect(agentCheckbox).toHaveAttribute("aria-checked", "true");

    // 4. Two-color split pill below document: blue "Пополни ... полиња ✨" and red "Избриши препораки"
    const fillPillBtn = screen.getByRole("button", { name: /Пополни \d+ поли?ња? ✨/ });
    expect(fillPillBtn.className).toContain("bg-blue-600");
    const clearPillBtn = screen.getByRole("button", { name: "Избриши препораки" });
    expect(clearPillBtn.className).toContain("bg-red-600");
    fireEvent.click(clearPillBtn);
    expect(screen.queryByRole("button", { name: "Избриши препораки" })).toBeNull();

    // 5. Clicking right (>) arrow previews Document 2, updates indicator to "2/5", and highlights Document 2 at top
    fireEvent.click(screen.getByRole("button", { name: "Следен документ" }));
    expect(screen.getByText("2/5")).toBeDefined();
    expect(
      screen.getByRole("button", { name: /Отвори документ 2: Одлука ЗТД/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("heading", { name: /Одлука и Изјава за основање \(Одлука ЗТД\)/ }),
    ).toBeDefined();
  });
});