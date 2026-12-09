import type { Metadata } from "next";
import { ThemeScope } from "@/components/theme";

export const metadata: Metadata = { title: "ASHA mode", robots: { index: false } };

export default function AshaLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeScope theme="mother" className="min-h-dvh">
      {children}
    </ThemeScope>
  );
}
