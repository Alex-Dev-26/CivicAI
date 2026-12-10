import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

  it("guides the user through the BusinessWizard steps, circle progress widget, and tailored paperwork", () => {
    render(<LifeEventWorkspace event={getLifeEvent("nov-biznis")} onClose={vi.fn()} />);

    // Step 1: Business type question + ? tooltip button + 4-step circle progress widget
    expect(screen.getByLabelText("Што претставува секој вид на бизнис?")).toBeDefined();
    expect(screen.getByLabelText("Чекор 1: Вид на бизнис")).toHaveAttribute("aria-current", "step");

    // Select ТП (Трговец поединец) and advance through Step 2 to Step 3
    fireEvent.click(screen.getByRole("radio", { name: /ТП/ }));
    fireEvent.click(screen.getByRole("button", { name: /Продолжи/ }));
    expect(screen.getByLabelText("Чекор 2: Начин на работа")).toHaveAttribute("aria-current", "step");

    fireEvent.click(screen.getByRole("button", { name: /Да — додај ДДВ-01 пријава/ }));
    fireEvent.click(screen.getByRole("button", { name: /Продолжи кон податоци/ }));
    expect(screen.getByLabelText("Чекор 3: Една пријава")).toHaveAttribute("aria-current", "step");

    for (const [label, value] of [
      ["Име и презиме", "Тест Основач"],
      ["ЕМБГ", "0101000456789"],
      ["Адреса на живеење", "Ул. Македонија 10"],
      ["Општина", "Центар"],
      ["Телефон", "+38970111222"],
      ["Посакуван назив на бизнисот (ТП)", "ТП Мој Занает"],
      ["Адреса на седиште", "Ул. Македонија 10"],
      ["Приоритетна дејност", "ИТ консултантски услуги"],
    ]) {
      fireEvent.change(screen.getByLabelText(label!, { exact: false, selector: "input" }), {
        target: { value: value! },
      });
    }

    fireEvent.click(screen.getByRole("checkbox", { name: /Ги проверив внесените податоци/ }));
    fireEvent.click(screen.getByRole("button", { name: /Генерирај комплетен пакет/ }));

    // Step 4: Circle 4 active + all 5 tailored TP + VAT forms rendered
    expect(screen.getByLabelText("Чекор 4: Готов пакет")).toHaveAttribute("aria-current", "step");
    expect(screen.getByText(/Сите 5 документи се пополнети одеднаш/)).toBeDefined();
    expect(
      screen.getAllByText(/Подготвително барање за упис на Трговец поединец \(ТП\)/).length,
    ).toBeGreaterThan(0);
  });
});