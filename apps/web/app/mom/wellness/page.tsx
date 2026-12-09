"use client";

import { ReadyPage } from "@/components/mom/ready-page";
import { Wellness } from "@/components/mom/wellness";

export default function WellnessPage() {
  return <ReadyPage>{(mother) => <Wellness key={mother.id} motherId={mother.id} />}</ReadyPage>;
}
