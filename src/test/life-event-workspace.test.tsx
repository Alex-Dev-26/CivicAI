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
});