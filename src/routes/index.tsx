import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Landmark } from "lucide-react";
import { Chat } from "@/components/Chat";
import { Topics } from "@/components/Topics";
import {
  CustomSituationView,
  LifeEventSelector,
  LifeEventWorkspace,
} from "@/components/LifeEventWorkspace";
import { getLifeEvent, type LifeEventId } from "@/lib/life-events";
import { CitizenProfileProvider, DEMO_INITIAL_PROFILE } from "@/lib/citizen-profile";
import { ProfileMenu } from "@/components/ProfileMenu";

const HOME_EXAMPLE_CHIPS = [
  "Како да извадам лична карта?",
  "Кои документи требаат за пасош?",
  "Како да отворам ДООЕЛ?",
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CivicAI — Твој водич низ државните услуги" },
      {
        name: "description",
        content:
          "Прашај на македонски и добиј јасен одговор: потребни документи, услови и чекори, со извори.",
      },
      { property: "og:title", content: "CivicAI — Твој водич низ државните услуги" },
      {
        property: "og:description",
        content: "AI асистент за државни услуги, закони и постапки во Северна Македонија.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [preset, setPreset] = useState<{ text: string; id: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [lifeEventId, setLifeEventId] = useState<LifeEventId | null>(null);
  const [customSituationOpen, setCustomSituationOpen] = useState(false);

  const showingHome = !lifeEventId && !customSituationOpen;
  const hideSiteHeader = lifeEventId === "nov-biznis" || lifeEventId === "novorodence";

  return (
    <CitizenProfileProvider initialProfile={DEMO_INITIAL_PROFILE}>
      <div className="min-h-screen bg-background text-foreground">
        <header
          className={`site-header sticky top-0 z-20 border-b border-border/80 bg-background/90 backdrop-blur-xs ${hideSiteHeader ? "hidden" : ""}`}
        >
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={() => {
                setLifeEventId(null);
                setCustomSituationOpen(false);
              }}
              className="inline-flex cursor-pointer items-center gap-2.5 text-foreground hover:opacity-80"
            >
              <Landmark className="h-6 w-6 text-primary" />
              <span className="font-serif text-xl font-bold tracking-tight">CivicAI</span>
            </button>
            <div className="flex items-center gap-4">
              <Link
                to="/how-it-works"
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                Како работи?
              </Link>
              <ProfileMenu />
            </div>
          </div>
        </header>

        <main
          className={`home-content mx-auto max-w-5xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14 ${showingHome ? "block" : "hidden"}`}
        >
          {/* Centered Hero + Primary Chat Box */}
          <section className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Еден асистент за државните услуги
            </p>
            <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
              Прашај што те интересира. Добиј јасен одговор.
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-base text-muted-foreground">
              Потребни документи, услови и чекори на македонски — со официјални извори.
            </p>

            <div className="mt-8 text-left">
              <Chat
                preset={preset}
                onBusyChange={setBusy}
                onLifeEvent={(id) => {
                  setCustomSituationOpen(false);
                  setLifeEventId(id);
                }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {HOME_EXAMPLE_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    setPreset((previous) => ({ text: chip, id: (previous?.id ?? 0) + 1 }))
                  }
                  className="cursor-pointer rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-foreground shadow-2xs transition-all hover:border-primary/40 hover:bg-interaction hover:text-primary disabled:opacity-50"
                >
                  {chip}
                </button>
              ))}
            </div>
          </section>

          {/* 3 Equal Life-Event Cards */}
          <LifeEventSelector
            onSelect={(id) => {
              setCustomSituationOpen(false);
              setLifeEventId(id);
            }}
            onCustomSituation={() => {
              setLifeEventId(null);
              setCustomSituationOpen(true);
            }}
          />

          {/* Smaller Popular Topics Below */}
          <Topics
            busy={busy}
            onQuestion={(text) => {
              setPreset((previous) => ({ text, id: (previous?.id ?? 0) + 1 }));
            }}
          />

          <p className="mt-10 text-center text-xs text-muted-foreground">
            CivicAI е помошна алатка. За конечни информации секогаш проверете кај надлежната
            институција.
          </p>
        </main>

        {customSituationOpen && !lifeEventId && (
          <CustomSituationView
            onClose={() => setCustomSituationOpen(false)}
            onLifeEvent={(id) => {
              setCustomSituationOpen(false);
              setLifeEventId(id);
            }}
          />
        )}

        <LifeEventWorkspace
          event={getLifeEvent(lifeEventId)}
          onClose={() => setLifeEventId(null)}
        />
      </div>
    </CitizenProfileProvider>
  );
}
