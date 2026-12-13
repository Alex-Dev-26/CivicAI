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

  it("supports comparison table picker, opt-in VAT, labeled thumbnails, 2/6 indicator, shared token sync, and PDF export of all compiled documents", () => {
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <LifeEventWorkspace event={getLifeEvent("nov-biznis")} onClose={vi.fn()} />
      </QueryClientProvider>,
    );

    // 1. Start Picker: comparison table + VAT (ДДВ-01) opt-in
    expect(screen.getByLabelText("Што претставува секој вид на бизнис?")).toBeDefined();
    expect(screen.getByRole("table", { name: "Правна форма" })).toBeDefined();
    expect(screen.getByText("ПДОО")).toBeDefined();
    const vatYesBtn = screen.getByRole("button", { name: /Да.*доброволна регистрација/i });
    expect(vatYesBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(vatYesBtn);
    expect(vatYesBtn).toHaveAttribute("aria-pressed", "true");

    // Compile documents (ДООЕЛ + Храна + Да = 6) and skip interstitial
    fireEvent.click(screen.getByRole("button", { name: /Компајлирај потребни документи/ }));
    expect(screen.getByText(/Се компајлираат сите потребни документи/)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /Отвори веднаш/ }));

    // 2. Document 1 active in header sketches with short labels and "1/6" indicator
    expect(
      screen.getByRole("button", { name: /Отвори документ 1: Образец ПО/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Изјава осн.")).toBeDefined();
    expect(screen.getByText("1/6")).toBeDefined();
    expect(screen.getByText("Изјава од управител и документ за идентификација")).toBeDefined();

    // 3. Shared data: entering founder name in Образец ПО syncs into Изјава за основање and defaults manager
    const firstNameInput = screen.getByRole("textbox", { name: "Име на подносител" });
    const lastNameInput = screen.getByRole("textbox", { name: "Презиме на подносител" });
    expect(lastNameInput.className).toContain("truncate");
    expect(lastNameInput.className).toContain("border-0");
    fireEvent.change(firstNameInput, { target: { value: "Петар" } });
    fireEvent.change(lastNameInput, { target: { value: "Стојановски" } });
    expect(lastNameInput).toHaveValue("Стојановски");

    const agentCheckbox = screen.getByRole("radio", { name: /Регистрационен агент/ });
    expect(agentCheckbox).toHaveAttribute("aria-checked", "false");
    fireEvent.click(agentCheckbox);
    expect(agentCheckbox).toHaveAttribute("aria-checked", "true");

    // 4. Two-color split pill inside document
    const fillPillBtn = screen.getByRole("button", { name: /Пополни \d+ поли?ња? ✨/ });
    expect(fillPillBtn.className).toContain("bg-blue-600");
    const clearPillBtn = screen.getByRole("button", { name: "Избриши препораки" });
    expect(clearPillBtn.className).toContain("bg-red-600");
    fireEvent.click(clearPillBtn);
    expect(screen.queryByRole("button", { name: "Избриши препораки" })).toBeNull();

    // 5. Next arrow previews Document 2 (verbatim Text A Изјава за основање) with synced founder & manager
    fireEvent.click(screen.getByRole("button", { name: "Следен документ" }));
    expect(screen.getByText("2/6")).toBeDefined();
    expect(
      screen.getByRole("button", { name: /Отвори документ 2: Изјава за основање/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("ЗА ОСНОВАЊЕ НА ДРУШТВО СО ОГРАНИЧЕНА ОДГОВОРНОСТ")).toBeDefined();
    const founderFields = screen.getAllByRole("textbox", { name: "Име и презиме на основач" });
    expect(founderFields[0]).toHaveValue("Петар Стојановски");
    expect(founderFields[1]).toHaveValue("Петар Стојановски");
    expect(screen.getByRole("textbox", { name: "Име и презиме на управител" })).toHaveValue("Петар Стојановски");

    // 6. Export prints every compiled document
    fireEvent.click(screen.getByRole("button", { name: /Експортирај/ }));
    fireEvent.click(screen.getByRole("button", { name: "Преземи ги сите документи (PDF)" }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    const printedSheets = container.querySelectorAll(".form-previews .prepared-form");
    expect(printedSheets.length).toBe(6);
    printSpy.mockRestore();
  });
});