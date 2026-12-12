import { createFileRoute, redirect } from "@tanstack/react-router";

// The landing page moved to "/". This keeps links that were already shared working.
export const Route = createFileRoute("/how-it-works")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
