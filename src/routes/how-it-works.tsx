import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/landing/LandingPage";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "Како работи CivicAI" },
      {
        name: "description",
        content:
          "Прашај на македонски, добиј одговор со извори и подготви ги документите за твојата ситуација.",
      },
      { property: "og:title", content: "Како работи CivicAI" },
      {
        property: "og:description",
        content: "Одговори со извори и пополнети документи за државните услуги.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});
