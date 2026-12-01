"use client";

import { EpdsFlow } from "@/components/mom/epds-flow";
import { useMom } from "@/components/mom/mom-context";
import { HomeSkeleton } from "@/components/mom/states";

export default function EpdsPage() {
  const { status } = useMom();
  if (status !== "ready") return <HomeSkeleton />;
  return <EpdsFlow />;
}
