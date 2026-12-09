"use client";

import { Garden } from "@/components/mom/garden";
import { ReadyPage } from "@/components/mom/ready-page";

export default function GardenPage() {
  return <ReadyPage>{(mother) => <Garden key={mother.id} mother={mother} />}</ReadyPage>;
}
