import type { Metadata } from "next";
import { ThemeScope } from "@/components/theme";

export const metadata: Metadata = {
  title: "Live demo",
  description: "MindMom demo control room: three synthetic mothers over eight weeks, replayed through the real safety layer and escalation workflow.",
  robots: { index: false },
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeScope theme="clinic" className="team-staff min-h-dvh">
      {children}
    </ThemeScope>
  );
}
