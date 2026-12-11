import { notFound } from "next/navigation";
import { JudgeTour } from "@/components/demo/judge-tour";

export default function JudgeTourPage() {
  if (process.env.DEMO_MODE === "false") notFound();
  return <JudgeTour />;
}
