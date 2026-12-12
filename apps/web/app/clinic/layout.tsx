import type { Metadata } from "next";
import { ThemeScope } from "@/components/theme";
import "./clinic.css";

export const metadata: Metadata = {
  title: "Care console",
  robots: { index: false, follow: false },
};

/** /clinic — clinician & counselor console. Light console (data-theme="clinic"). */
export default function ClinicLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeScope theme="clinic" className="team-staff min-h-dvh" data-clinic-surface>
      {children}
    </ThemeScope>
  );
}
