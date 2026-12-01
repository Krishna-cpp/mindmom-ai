"use client";

import { useMom } from "@/components/mom/mom-context";
import { Privacy } from "@/components/mom/privacy";
import { HomeSkeleton } from "@/components/mom/states";

export default function PrivacyPage() {
  const { status } = useMom();
  if (status !== "ready") return <HomeSkeleton />;
  return <Privacy />;
}
