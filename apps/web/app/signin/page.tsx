import type { Metadata } from "next";
import { SignIn } from "@/components/auth/signin";
import { LavenderWorld } from "@/components/cinematic/world";

export const metadata: Metadata = { title: "Sign in · MindMom" };

/** Sign-in / role select. Static lavender still only: zero WebGL on this route (lib/__tests__/webgl-budget.test.ts). */
export default function SignInPage() {
  return (
    <main data-theme="mother" className="relative isolate flex min-h-dvh items-center px-[var(--mm-gutter)] py-16">
      <div aria-hidden className="fixed inset-0 -z-10"><LavenderWorld /></div>
      <SignIn />
    </main>
  );
}
