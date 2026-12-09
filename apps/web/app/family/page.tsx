import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/http";
import { LavenderWorld } from "@/components/cinematic/world";
import { Dock } from "@/components/cinematic/dock";
import { FamilyApp } from "@/components/family/family-app";

export const metadata: Metadata = { title: "Family · MindMom", robots: { index: false } };

/** Trusted family. Server-enforced role; the API returns only family-directed requests (lib/care.ts). No WebGL. */
export default async function FamilyPage() {
  const s = await getSession();
  if (s?.role !== "family") redirect("/signin#demo");
  return (
    <main data-theme="mother" className="relative isolate min-h-dvh px-[var(--mm-gutter)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-10">
      <div aria-hidden className="fixed inset-0 -z-10"><LavenderWorld variant="dawn" /></div>
      <FamilyApp />
      <Dock role="family" />
    </main>
  );
}
