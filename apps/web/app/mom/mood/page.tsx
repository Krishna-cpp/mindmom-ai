"use client";

import { Mood } from "@/components/mom/mood";
import { useMom } from "@/components/mom/mom-context";
import { ErrorState, HomeSkeleton } from "@/components/mom/states";

export default function MoodPage() {
  const { mother, motherId, status, refresh } = useMom();
  if (status === "error") return <ErrorState onRetry={refresh} />;
  if (status !== "ready" || !mother || !motherId) return <HomeSkeleton />;
  return <Mood key={motherId} motherId={motherId} mother={mother} onSaved={refresh} />;
}
