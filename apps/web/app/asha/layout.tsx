import type { Metadata } from "next";
import { NoiseOverlay } from "@/components/motion/noise-overlay";
import { ThemeScope } from "@/components/theme";

export const metadata: Metadata = { title: "ASHA mode", robots: { index: false } };

export default function AshaLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeScope theme="mother" className="min-h-dvh">
      {children}
      <NoiseOverlay position="fixed" opacity={0.03} />
    </ThemeScope>
  );
}
