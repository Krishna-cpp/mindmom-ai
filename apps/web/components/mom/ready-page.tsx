"use client";

import type { ReactNode } from "react";
import type { MotherView } from "@/lib/services/mother";
import { useMom } from "./mom-context";
import { ErrorState, HomeSkeleton } from "./states";

export function ReadyPage({ children }: { children: (mother: MotherView) => ReactNode }) {
  const { mother, status, refresh } = useMom();
  if (status === "error") return <ErrorState onRetry={refresh} />;
  if (status !== "ready" || !mother) return <HomeSkeleton />;
  return children(mother);
}
