"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useHasHydrated, useStore } from "@/lib/store";

// Only fixture-only journey routes are accessible without onboarding in Flow.
// Real profile, contract, scene and intimacy routes retain their existing gate.
const FLOW_FIXTURE_ROUTES = new Set([
  "/hotter/journey", "/hotter/journey/self", "/hotter/journey/self/conversation", "/hotter/journey/self/discovery",
  "/hotter/journey/connection", "/hotter/journey/connection/people", "/hotter/journey/connection/people/compare",
  "/hotter/journey/connection/people/noor", "/hotter/journey/connection/people/noor-alt",
  "/hotter/journey/connection/people/jules", "/hotter/journey/connection/people/jules-empty",
  "/hotter/journey/together", "/hotter/journey/together/atelier", "/hotter/journey/together/atelier/agreements",
  "/hotter/journey/together/atelier/scenes",
]);

const PUBLIC_ROUTES = ["/", "/about", "/security", "/offline"] as const;

function isPublicRoute(pathname: string) {
  return PUBLIC_ROUTES.some((route) =>
    route === "/" ? pathname === route : pathname === route || pathname.startsWith(`${route}/`),
  );
}

export default function OnboardingRouteGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hasHydrated = useHasHydrated();
  const onboardingComplete = useStore((state) => state.onboardingComplete);
  const flowFixture = process.env.NEXT_PUBLIC_FLOW_PREVIEW === "1" && FLOW_FIXTURE_ROUTES.has(pathname);
  const requiresOnboarding = !isPublicRoute(pathname) && !flowFixture;
  const allowed = onboardingComplete || process.env.NEXT_PUBLIC_MOTION_PREVIEW === "1";
  const blocked = requiresOnboarding && hasHydrated && !allowed;

  useEffect(() => {
    if (blocked) router.replace("/");
  }, [blocked, router]);

  // Fail closed on protected routes: never mount local profile/compare/contract
  // content until persisted onboarding state has been checked.
  if (requiresOnboarding && (!hasHydrated || !allowed)) return null;

  return children;
}
