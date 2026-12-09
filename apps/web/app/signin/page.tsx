import type { Metadata } from "next";
import { SignIn } from "@/components/auth/signin";
import { SkyBackdrop } from "@/components/cinematic/backdrops";

export const metadata: Metadata = { title: "Sign in · MindMom" };

/** Sign-in / role select. Static cloud photograph only: zero WebGL on this route (lib/__tests__/webgl-budget.test.ts). */
export default function SignInPage() {
  return (
    <main data-theme="mother" className="relative isolate flex min-h-dvh items-center px-[var(--mm-gutter)] py-16">
      <SkyBackdrop className="-z-10" />
      <SignIn />
    </main>
  );
}
