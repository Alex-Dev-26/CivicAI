import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LifeEventWorkspace } from "@/components/LifeEventWorkspace";
import { getLifeEvent } from "@/lib/life-events";
import {
  DEFAULT_NEWBORN_CONFIG,
  buildNewbornPreviewValues,
  compileRequiredNewbornDocuments,
  getDefaultNewbornCheckboxes,
  updateNewbornChoice,
} from "@/lib/newborn-documents";
import { resolveNewbornLegalContext } from "@/lib/document-ai-context";

vi.mock("@tanstack/react-start", () => ({
  useServerFn: (fn: unknown) => fn,
  createServerFn: () => ({ inputValidator: () => ({ handler: () => vi.fn() }), handler: () => vi.fn() }),
}));

// Signed-in parent with a saved profile, so the studio can suggest parent fields.
vi.mock("@/lib/citizen-profile", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/citizen-profile")>();
  return {
    ...actual,
    useCitizenProfile: () => ({ ...actual.useCitizenProfile(), profile: actual.DEMO_CITIZEN_PROFILE }),
  };
});

afterEach(cleanup);
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.spyOn(window, "scrollTo").mockImplementation(() => {});

describe("Newborn document packet", () => {
  it("always compiles 4 documents and adds ФЗО Н2 and МВР passport only on opt-in", () => {
    expect(compileRequiredNewbornDocuments(DEFAULT_NEWBORN_CONFIG).map((d) => d.id)).toEqual([
      "uvmk-upis",
      "fzo-zo1",
      "fzo-pediatar",
      "csr-pomosh",
    ]);
    const all = compileRequiredNewbornDocuments({ birthOrder: "second", union: "extramarital", employedParent: true, needsPassport: true });
    expect(all.map((d) => d.id)).toEqual(["uvmk-upis", "fzo-zo1", "fzo-pediatar", "csr-pomosh", "fzo-porodilno", "mvr-pasosh"]);
  });

  it("prepares the one-off aid sheet only for a first or second child", () => {
    const ids = compileRequiredNewbornDocuments({ ...DEFAULT_NEWBORN_CONFIG, birthOrder: "third" }).map((d) => d.id);
    expect(ids).toEqual(["uvmk-upis", "fzo-zo1", "fzo-pediatar"]);
    expect(getDefaultNewbornCheckboxes({ ...DEFAULT_NEWBORN_CONFIG, birthOrder: "second" })).toMatchObject({
      "csr-order-first": false,
      "csr-order-second": true,
    });
  });

  it("never suggests child data from the saved profile", () => {
    const preview = buildNewbornPreviewValues({ firstName: "Ана", embg: "0101990450006", companyName: "X" });
    expect(preview).toEqual({ firstName: "Ана", embg: "0101990450006" });
  });

  it("keeps union and birth-place choices exclusive", () => {
    expect(updateNewbornChoice({ "uvmk-union-marital": true }, "uvmk-union-extramarital", true)).toEqual({
      "uvmk-union-marital": false,
      "uvmk-union-extramarital": true,
    });
  });

  it("maps every newborn document title to its own legal context", () => {
    for (const doc of compileRequiredNewbornDocuments({ birthOrder: "first", union: "marital", employedParent: true, needsPassport: true })) {
      expect(resolveNewbornLegalContext(doc.officialTitle)).toBeTruthy();
    }
    expect(resolveNewbornLegalContext("ПРИЈАВА ЗА УПИС НА ОСНОВАЊЕ НА СУБЈЕКТ")).toBeUndefined();
  });
});

describe("Newborn studio UX", () => {
  it("goes from the start picker to the studio with borderless inputs, EMBG boxes and the split pill", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LifeEventWorkspace event={getLifeEvent("novorodence")} onClose={vi.fn()} />
      </QueryClientProvider>,
    );

    // 1. Start picker: opt in to maternity pay
    expect(screen.getByRole("heading", { name: "Новороденче" })).toBeDefined();
    const employedYes = screen.getByRole("button", { name: /Да — вклучи ФЗО надоместок на плата/ });
    expect(employedYes).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(employedYes);
    expect(employedYes).toHaveAttribute("aria-pressed", "true");

    // 2. Compile, skip the 1.1s animation
    fireEvent.click(screen.getByRole("button", { name: /Подготви ги листовите/ }));
    expect(screen.getByText(/Се составуваат подготвителните листови/)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /Отвори веднаш/ }));

    // 3. Document 1 (УВМК) active, 5 documents with Н2 included
    expect(screen.getByRole("button", { name: /Отвори лист 1: УВМК · Упис/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("1/5")).toBeDefined();

    // 4. Borderless caret-only input, child data typed directly
    const childName = screen.getByRole("textbox", { name: "Име и презиме на детето" });
    expect(childName.className).toContain("truncate");
    expect(childName.className).toContain("border-0");
    fireEvent.change(childName, { target: { value: "Тест Детевски" } });
    expect(childName).toHaveValue("Тест Детевски");

    // 5. 13-digit EMBG boxes accept a pasted number
    const group = screen.getByRole("group", { name: "ЕМБГ на родител" });
    fireEvent.paste(within(group).getByLabelText("ЕМБГ на родител — цифра 1"), {
      clipboardData: { getData: () => "0101990450006" },
    });
    expect(within(group).getByLabelText("ЕМБГ на родител — цифра 13")).toHaveValue("6");

    // 6. Union switch in the document is exclusive
    const extramarital = screen.getByRole("radio", { name: "Вонбрачна заедница" });
    fireEvent.click(extramarital);
    expect(extramarital).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Брачна заедница" })).toHaveAttribute("aria-checked", "false");

    // 7. Blue fill / red clear split pill
    const fill = screen.getByRole("button", { name: /Пополни \d+ поли?ња? ✨/ });
    expect(fill.className).toContain("bg-blue-600");
    expect(screen.getByRole("button", { name: "Избриши препораки" }).className).toContain("bg-red-600");
    fireEvent.click(fill);
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Презиме на родител" })).toHaveValue("Гапковски"));
    expect(screen.getByRole("textbox", { name: "Име и презиме на детето" })).toHaveValue("Тест Детевски");

    // 8. Next arrow moves to document 2 (ФЗО ЗО-1), where remaining profile fields (ЕЗБО, ЕМБГ на детето) can be filled
    fireEvent.click(screen.getByRole("button", { name: "Следен лист" }));
    expect(screen.getByText("2/5")).toBeDefined();
    expect(screen.getByRole("button", { name: /Отвори лист 2: ФЗО · ЗО-1/ })).toHaveAttribute("aria-pressed", "true");
    const fillDoc2 = screen.getByRole("button", { name: /Пополни \d+ поли?ња? ✨/ });
    fireEvent.click(fillDoc2);
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "ЕЗБО на осигурениот родител" })).toHaveValue("1004589231"),
    );
    expect(screen.queryByRole("button", { name: "Избриши препораки" })).toBeNull();

    // 9. Back returns to the picker, not to the chat
    fireEvent.click(screen.getByRole("button", { name: "Назад" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "Новороденче" })).toBeVisible());
  }, 15_000);
});
