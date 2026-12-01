"use client";

import { useMom } from "@/components/mom/mom-context";
import { HomeSkeleton } from "@/components/mom/states";
import { Weeks } from "@/components/mom/weeks";

export default function WeeksPage() {
  const { status } = useMom();
  if (status !== "ready") return <HomeSkeleton />;
  return <Weeks />;
}
