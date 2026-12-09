"use client";

import { Insights } from "@/components/mom/insights";
import { useMom } from "@/components/mom/mom-context";
import { ErrorState, HomeSkeleton } from "@/components/mom/states";

export default function InsightsPage() {
  const { mother, status, refresh } = useMom();
  if (status === "error") return <ErrorState onRetry={refresh} />;
  if (status !== "ready" || !mother) return <HomeSkeleton />;
  return <Insights mother={mother} />;
}
