import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/landing/LandingPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CivicAI — Твој водич низ државните услуги" },
      {
        name: "description",
        content:
          "Прашај на македонски, добиј одговор со извори и подготви ги документите за твојата ситуација.",
      },
      { property: "og:title", content: "CivicAI — Твој водич низ државните услуги" },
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
