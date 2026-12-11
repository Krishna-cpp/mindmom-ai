import type { Metadata } from "next";
import { SignIn } from "@/components/auth/signin";

export const metadata: Metadata = { title: "Sign in · MindMom" };

/** Sign-in / role select. Zero WebGL on this route (lib/__tests__/webgl-budget.test.ts). */
export default function SignInPage() {
  return (
    <main data-theme="mother" className="team-signin pop-app-surface relative isolate flex min-h-dvh items-center px-[var(--mm-gutter)] py-16">
      <SignIn />
    </main>
  );
}
