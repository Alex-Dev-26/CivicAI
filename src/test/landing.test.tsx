import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";
import { afterEach, describe, expect, it } from "vitest";
import { LandingPage } from "@/components/landing/LandingPage";
import { routeTree } from "@/routeTree.gen";

afterEach(cleanup);

describe("Landing page", () => {
  it("is the default page, with the chat at /chat", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/").at(-1)?.routeId).toBe("/");
    expect(router.matchRoutes("/chat").at(-1)?.routeId).toBe("/chat");
  });

  it("shows the six sections and sends visitors to the chat", async () => {
    const router = createRouter({
      routeTree: createRootRoute({ component: LandingPage }),
      history: createMemoryHistory(),
    });
    render(<RouterProvider router={router} />);

    expect(await screen.findByRole("heading", { level: 1 })).toBeDefined();
    for (const title of [
      "Три чекори до готови документи",
      "Одговори што можеш да ги провериш",
      "Само документите што ти требаат",
      "Твоите податоци, твоја одлука",
      "Почни со едно прашање",
    ]) {
      expect(screen.getByRole("heading", { level: 2, name: title })).toBeDefined();
    }
    expect(screen.getByRole("link", { name: /Прашај CivicAI/ }).getAttribute("href")).toBe("/chat");
  });
});
