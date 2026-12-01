import type { Metadata, Viewport } from "next";
import { MomProvider } from "@/components/mom/mom-context";
import { MomShell } from "@/components/mom/shell";
import { ServiceWorkerRegister } from "@/components/mom/sw-register";
import { NoiseOverlay } from "@/components/motion/noise-overlay";
import { ThemeScope } from "@/components/theme";

export const metadata: Metadata = {
  title: "Today",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "MindMom", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F6F1EA",
};

export default function MomLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeScope theme="mother" className="min-h-dvh">
      <MomProvider>
        <MomShell>{children}</MomShell>
      </MomProvider>
      <NoiseOverlay position="fixed" opacity={0.035} />
      <ServiceWorkerRegister />
    </ThemeScope>
  );
}
