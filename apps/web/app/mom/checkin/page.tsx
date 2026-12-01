"use client";

import { CheckinFlow } from "@/components/mom/checkin-flow";
import { useMom } from "@/components/mom/mom-context";
import { HomeSkeleton } from "@/components/mom/states";

export default function CheckinPage() {
  const { status } = useMom();
  if (status !== "ready") return <HomeSkeleton />;
  return <CheckinFlow />;
}
