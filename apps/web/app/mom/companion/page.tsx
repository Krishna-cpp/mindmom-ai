"use client";

import { Companion } from "@/components/mom/companion";
import { useMom } from "@/components/mom/mom-context";
import { ErrorState, HomeSkeleton } from "@/components/mom/states";

export default function CompanionPage() {
  const { status, motherId, refresh } = useMom();
  if (status === "error") return <ErrorState onRetry={refresh} />;
  if (status !== "ready" || !motherId) return <HomeSkeleton variant="companion" />;
  return <Companion key={motherId} motherId={motherId} />;
}
