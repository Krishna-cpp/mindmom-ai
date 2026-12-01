import { Suspense } from "react";
import { TriageQueue } from "@/components/clinic/queue";

export const metadata = { title: "Triage queue" };

export default function QueuePage() {
  return (
    <Suspense>
      <TriageQueue />
    </Suspense>
  );
}
