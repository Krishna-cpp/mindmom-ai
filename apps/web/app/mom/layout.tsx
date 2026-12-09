import type { Metadata, Viewport } from "next";
import { MomProvider } from "@/components/mom/mom-context";
import { MomShell } from "@/components/mom/shell";
import { ServiceWorkerRegister } from "@/components/mom/sw-register";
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
  themeColor: "#F8F4FA",
};

export default function MomLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeScope theme="mother" className="min-h-dvh">
      <MomProvider>
        <MomShell>{children}</MomShell>
      </MomProvider>
      <ServiceWorkerRegister />
    </ThemeScope>
  );
}
