import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mergeProfileUpdates, safeProfileUpdates, visibleProfileSections } from "@/lib/profile-sections";
import { CitizenProfileProvider, DEMO_INITIAL_PROFILE, useCitizenProfile } from "@/lib/citizen-profile";
import { ProfileMenu } from "@/components/ProfileMenu";
import { ProfileSavePrompt } from "@/components/ProfileSavePrompt";
import { decryptProfilePayload, decryptProfileWithLegacyRecovery, encryptProfilePayload } from "@/lib/profile-vault";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: vi.fn(async () => ({ data: { session: null } })), onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })) } } }));
afterEach(() => cleanup());
const updates = [{ section_title: "Податоци за компанија", label: "Назив", value: "Златно Класје", field_key: "companyName" }];
describe("Reviewed dynamic profiles", () => {
  it("keeps custom sections and every known field visible", () => {
    const custom = mergeProfileUpdates([], updates);
    const visible = visibleProfileSections({ companyName: "Златно Класје", foundingCapital: "5000", accountantEmbg: "1205994450019" }, custom);
    expect(visible.flatMap((s) => s.items).map((i) => i.fieldKey)).toEqual(expect.arrayContaining(["companyName", "foundingCapital", "accountantEmbg"]));
    expect(visible.flatMap((s) => s.items).filter((i) => i.fieldKey === "companyName")).toHaveLength(1);
  });
  it("rejects raw EMBG, protected masks and unknown AI bindings", () => {
    expect(safeProfileUpdates([...updates, { ...updates[0], value: "1205994450019" }, { ...updates[0], value: "[ЕМБГ_ЗАШТИТЕН]" }, { ...updates[0], field_key: "invented" }])).toEqual(updates);
  });
  it("stores nothing before review and merges local EMBG with accepted AI facts only in memory", async () => {
    function Current() { const { profile } = useCitizenProfile(); return <output data-testid="profile">{JSON.stringify(profile)}</output>; }
    render(<CitizenProfileProvider><ProfileSavePrompt latestRawMessage="Мојот ЕМБГ е 1205994450019" profileUpdates={updates} /><Current /></CitizenProfileProvider>);
    expect(screen.getByTestId("profile")).toHaveTextContent("{}");
    fireEvent.click(screen.getByRole("button", { name: "Да, зачувај" }));
    await waitFor(() => expect(screen.getByTestId("profile")).toHaveTextContent("Златно Класје"));
    expect(screen.getByTestId("profile")).toHaveTextContent("1205994450019");
    expect(screen.getByText(/Зачувано само во меморијата/)).toBeVisible();
  });
  it("preserves encrypted sections and recovers legacy envelopes only with an explicit new secret", async () => {
    const sections = mergeProfileUpdates([], updates);
    const envelope = await encryptProfilePayload({ companyName: "Златно Класје", sections }, "new-pin");
    expect(await decryptProfilePayload(envelope, "new-pin")).toEqual({ companyName: "Златно Класје", sections });
    const legacy = await encryptProfilePayload({ fullName: "Тест" }, "owner-id");
    await expect(decryptProfileWithLegacyRecovery(legacy, "", "owner-id")).rejects.toThrow();
    const recovered = await decryptProfileWithLegacyRecovery(legacy, "new-pin", "owner-id");
    const rewritten = await encryptProfilePayload(recovered, "new-pin");
    await expect(decryptProfilePayload(rewritten, "owner-id")).rejects.toThrow();
    expect(await decryptProfilePayload(rewritten, "new-pin")).toEqual({ fullName: "Тест" });
  });
  it("shows only name/surname initially in ProfileMenu, loads government register data on click, and uses eye icon instead of Око", async () => {
    render(<CitizenProfileProvider initialProfile={DEMO_INITIAL_PROFILE}><ProfileMenu /></CitizenProfileProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Кориснички профил" }));
    expect(screen.getByText("Александар")).toBeVisible();
    expect(screen.getByText("Гапковски")).toBeVisible();
    expect(screen.queryByText("ЕМБГ")).toBeNull();
    expect(screen.getByRole("button", { name: "Информации за државните податоци" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Преземи државни податоци/ }));
    await waitFor(() => expect(screen.getByText("ЕМБГ")).toBeVisible());
    expect(screen.queryByText("Око")).toBeNull();
    expect(screen.getByRole("button", { name: "Прикажи или скриј ЕМБГ" })).toBeVisible();
  });
});