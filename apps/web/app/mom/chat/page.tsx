"use client";

import { Chat } from "@/components/mom/chat";
import { useMom } from "@/components/mom/mom-context";
import { HomeSkeleton } from "@/components/mom/states";

export default function ChatPage() {
  const { status } = useMom();
  if (status !== "ready") return <HomeSkeleton />;
  return <Chat />;
}
