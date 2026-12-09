"use client";

import { Journal } from "@/components/mom/journal";
import { ReadyPage } from "@/components/mom/ready-page";

export default function JournalPage() {
  return <ReadyPage>{(mother) => <Journal key={mother.id} motherId={mother.id} />}</ReadyPage>;
}
