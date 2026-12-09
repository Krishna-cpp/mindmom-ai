"use client";
/**
 * Sign-in / register / forgot-password (MOCK: no credential backend in the prototype) + Demo access (REAL demo login).
 * Production identity: hospital OIDC for staff, phone OTP / ABHA for mothers; roles assigned and verified server-side.
 */
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Baby, Eye, EyeOff, HandHeart, Loader2, ShieldCheck, Stethoscope, UserRound } from "lucide-react";
import { credentialSignIn, demoLogin, requestPasswordReset, type DemoRole } from "@/lib/services/auth";
import { GlassPanel, MonoLabel } from "../cinematic/glass";

type Mode = "signin" | "register" | "forgot";
const DEMO: Array<{ role: DemoRole; label: string; desc: string; icon: React.ComponentType<{ className?: string }>; to: string }> = [
  { role: "mother", label: "Mother", desc: "Meera · synthetic persona", icon: Baby, to: "/mom" },
  { role: "clinician", label: "Doctor / Counselor", desc: "Triage console", icon: Stethoscope, to: "/clinic" },
  { role: "asha", label: "ASHA worker", desc: "Field tool, works offline", icon: HandHeart, to: "/asha" },
  { role: "family", label: "Trusted family", desc: "Only what she shares", icon: UserRound, to: "/family" },
  { role: "admin", label: "Admin", desc: "Users, audit log", icon: ShieldCheck, to: "/admin" },
];

export function SignIn() {
  const router = useRouter();
  const [mode, setMode] = React.useState<Mode>("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [show, setShow] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<{ tone: "error" | "info" | "ok"; text: string } | null>(null);
  const [demoBusy, setDemoBusy] = React.useState<DemoRole | null>(null);

  const emailOk = /^\S+@\S+\.\S+$/.test(email);
  const pwOk = password.length >= 8;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!emailOk) return setMsg({ tone: "error", text: "Enter a valid email address." });
    if (mode === "forgot") {
      setBusy(true);
      await requestPasswordReset(email);
      setBusy(false);
      return setMsg({ tone: "ok", text: "If an account exists, a reset link would be sent. (Simulated in this prototype: no email is sent.)" });
    }
    if (!pwOk) return setMsg({ tone: "error", text: "Password must be at least 8 characters." });
    setBusy(true);
    const r = await credentialSignIn(email, password);
    setBusy(false);
    setMsg({ tone: "info", text: r.reason === "demo-only" ? "This prototype has no account system yet. Use Demo access below to enter any role." : "Check your email and password." });
  }

  async function enterDemo(role: DemoRole, to: string) {
    setDemoBusy(role);
    setMsg(null);
    try {
      let motherId: string | undefined;
      if (role === "mother") {
        const d = (await (await fetch("/api/demo")).json()) as { personas?: Array<{ id: string; motherId: string | null }> };
        motherId = d.personas?.find((p) => p.id === "meera")?.motherId ?? undefined;
        if (!motherId) throw new Error("Demo data is not seeded yet: open /demo and press Reset demo data.");
        try {
          localStorage.setItem("mm_mother_id", motherId);
        } catch {
          /* ignore */
        }
      }
      await demoLogin(role, { motherId, name: role === "asha" ? "Sunita" : undefined });
      router.push(to);
    } catch (e) {
      setMsg({ tone: "error", text: e instanceof Error ? e.message : "Couldn't start the demo. Please try again." });
      setDemoBusy(null);
    }
  }

  const tabs: Array<[Mode, string]> = [["signin", "Sign in"], ["register", "Create account"]];
  return (
    <div className="mx-auto grid w-full max-w-[1080px] gap-6 lg:grid-cols-[1fr_1fr]">
      <GlassPanel className="mm-enter">
        <Link href="/" className="font-display text-2xl">MindMom</Link>
        <h1 className={mode === "forgot" ? "mt-6 font-display text-3xl" : "sr-only"}>
          {mode === "forgot" ? "Reset your password" : "MindMom account access"}
        </h1>
        {mode !== "forgot" && (
          <div role="group" aria-label="Account action" className="mt-6 grid grid-cols-2 rounded-full bg-[var(--mm-surface-sunken)] p-1">
            {tabs.map(([m, label]) => (
              <button key={m} aria-pressed={mode === m} type="button" onClick={() => (setMode(m), setMsg(null))} className={`min-h-11 rounded-full text-sm font-medium transition-colors duration-150 ${mode === m ? "bg-[var(--mm-surface-raised)] shadow-sm" : "text-[var(--mm-ink-muted)]"}`}>
                {label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Email
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!email && !emailOk} className="mm-input" placeholder="you@example.com" />
          </label>
          {mode !== "forgot" && (
            <div className="flex flex-col gap-1.5 text-sm font-medium">
              <label htmlFor="account-password">Password</label>
              <span className="relative">
                <input id="account-password" type={show ? "text" : "password"} autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!password && !pwOk} className="mm-input w-full pr-12" />
                <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-0 right-1 grid w-11 place-items-center text-[var(--mm-ink-muted)]">
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </span>
            </div>
          )}
          {msg && (
            <p role={msg.tone === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${msg.tone === "error" ? "bg-[var(--mm-destructive-soft)] text-[var(--mm-destructive-soft-ink)]" : msg.tone === "ok" ? "bg-[var(--mm-sage-soft)] text-[var(--mm-sage-ink)]" : "bg-[var(--mm-accent-soft)] text-[var(--mm-accent-soft-ink)]"}`}>
              {msg.text}
            </p>
          )}
          <button type="submit" disabled={busy} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--mm-ink)] text-[15px] font-medium text-[var(--mm-ink-inverse)] disabled:opacity-60">
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {mode === "signin" ? "Sign in" : mode === "register" ? "Create account" : "Send reset link"}
          </button>
          <button type="button" onClick={() => (setMode(mode === "forgot" ? "signin" : "forgot"), setMsg(null))} className="min-h-11 text-sm text-[var(--mm-ink-muted)] underline underline-offset-2">
            {mode === "forgot" ? "Back to sign in" : "Forgot password?"}
          </button>
          <MonoLabel as="p" className="text-[var(--mm-ink-subtle)]">Accounts are simulated in this prototype</MonoLabel>
        </form>
      </GlassPanel>

      <GlassPanel id="demo" className="mm-enter">
        <MonoLabel as="p" className="text-[var(--mm-accent)]">Demo access</MonoLabel>
        <h2 className="mt-2 font-display text-3xl leading-tight">Enter as any role</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--mm-ink-muted)]">Synthetic accounts for judging. In production, roles are assigned and verified by the hospital system, never self-selected.</p>
        <ul className="mt-6 flex flex-col gap-2">
          {DEMO.map((d) => (
            <li key={d.role}>
              <button type="button" disabled={!!demoBusy} onClick={() => enterDemo(d.role, d.to)} className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-surface)] px-4 text-left transition-colors duration-150 hover:border-[var(--mm-accent)] disabled:opacity-60" data-testid={`demo-${d.role}`}>
                <d.icon className="size-5 shrink-0 text-[var(--mm-accent)]" />
                <span className="flex-1">
                  <span className="block text-[15px] font-medium">{d.label}</span>
                  <span className="block text-xs text-[var(--mm-ink-muted)]">{d.desc}</span>
                </span>
                {demoBusy === d.role ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ArrowRight className="size-4 text-[var(--mm-ink-subtle)]" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      </GlassPanel>
    </div>
  );
}
