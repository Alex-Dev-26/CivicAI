import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewbornDocumentStudio } from "@/components/NewbornDocumentStudio";
import {
  addDays,
  addMonths,
  buildNewbornCalendarIcs,
  buildNewbornDeadlines,
  buildNewbornVisits,
  getDocumentDeadline,
  parseBirthDate,
  startOfTodayUtc,
  toIsoDateString,
  toLocalDateString,
  withStatus,
} from "@/lib/newborn-plan";

vi.mock("@tanstack/react-start", () => ({
  useServerFn: (fn: unknown) => fn,
  createServerFn: () => ({ inputValidator: () => ({ handler: () => vi.fn() }), handler: () => vi.fn() }),
}));
afterEach(cleanup);
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));

describe("Newborn deadlines", () => {
  it("parses Macedonian and ISO dates and rejects impossible ones", () => {
    expect(parseBirthDate("01.12.2026")?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(parseBirthDate("2026-12-01")?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(parseBirthDate("1/2/2026")?.toISOString()).toBe("2026-02-01T00:00:00.000Z");
    expect(parseBirthDate("31.02.2026")).toBeNull();
    expect(parseBirthDate("")).toBeNull();
  });

  it("adds calendar months and clamps to the end of the month", () => {
    expect(toLocalDateString(addMonths(utc(2026, 11, 30), 3))).toBe("28.02.2027");
    expect(toLocalDateString(addMonths(utc(2026, 12, 1), 3))).toBe("01.03.2027");
  });

  it("computes the verified deadlines from the birth date", () => {
    const byId = Object.fromEntries(buildNewbornDeadlines(utc(2026, 12, 1)).map((d) => [d.id, toLocalDateString(d.date)]));
    expect(byId).toMatchObject({ "uvmk-30": "31.12.2026", "uvmk-45": "15.01.2027", "csr-3m": "01.03.2027", "checkup-9m": "01.09.2027" });
  });

  it("marks overdue and soon deadlines and moves УВМК to the 45-day limit after day 30", () => {
    const birth = utc(2026, 11, 1);
    const today = utc(2026, 12, 12);
    const statuses = Object.fromEntries(withStatus(buildNewbornDeadlines(birth), today).map((d) => [d.id, d.status]));
    expect(statuses["uvmk-30"]).toBe("overdue");
    expect(statuses["uvmk-45"]).toBe("soon");
    expect(statuses["csr-3m"]).toBe("upcoming");
    const uvmk = getDocumentDeadline("uvmk-upis", birth, today);
    expect(uvmk?.id).toBe("uvmk-45");
    expect(uvmk?.daysLeft).toBe(4);
  });

  it("groups visits by place in dependency order", () => {
    expect(buildNewbornVisits({ birthOrder: "first", union: "marital", employedParent: false, needsPassport: false }).map((v) => v.id)).toEqual(["uvmk", "fzo", "pediatar", "csr"]);
    const all = buildNewbornVisits({ birthOrder: "second", union: "extramarital", employedParent: true, needsPassport: true });
    expect(all.map((v) => v.id)).toEqual(["uvmk", "fzo", "pediatar", "csr", "mvr"]);
    expect(all[1]!.docIds).toEqual(["fzo-zo1", "fzo-porodilno"]);
    expect(all[0]!.bring.join(" ")).toContain("признавање татковство");
  });

  it("exports a valid calendar with reminders and no personal data", () => {
    const ics = buildNewbornCalendarIcs(utc(2026, 12, 1), new Date("2026-12-12T10:00:00Z"));
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(6);
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("TRIGGER:-P3D");
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics).not.toMatch(/\d{13}/);
  });
});

describe("Newborn plan panel", () => {
  it("fills the birth date, shows dated deadlines, the visit plan and the deadline on the document", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <NewbornDocumentStudio skipStartPicker onClose={vi.fn()} />
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Отвори веднаш →" }));
    fireEvent.click(screen.getByRole("button", { name: /План и рокови/ }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/Внесете датум на раѓање/)).toBeDefined();

    const birth = addDays(startOfTodayUtc(), -5);
    const due = toLocalDateString(addDays(birth, 30));
    fireEvent.change(within(dialog).getByLabelText("Датум на раѓање за пресметка на роковите"), { target: { value: toIsoDateString(birth) } });
    expect(within(dialog).getByText("Пријава на раѓањето и личното име (УВМК)")).toBeDefined();
    expect(within(dialog).getByText(`до ${due}`)).toBeDefined();
    expect(within(dialog).getByText("УВМК — матична служба во подрачјето на породилиштето")).toBeDefined();
    expect(within(dialog).getByRole("button", { name: /Додај ги роковите во календар/ })).toBeEnabled();

    // Close the dialog: the birth date landed in the document and the paper shows the personal deadline
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.getByRole("textbox", { name: "Датум на раѓање на детето" })).toHaveValue(toLocalDateString(birth));
    expect(screen.getByText(`Ваш рок: до ${due} (уште 25 дена)`)).toBeDefined();
  });
});
