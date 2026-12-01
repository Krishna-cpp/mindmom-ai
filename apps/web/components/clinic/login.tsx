"use client";

import { ArrowRight, Building2, HeartHandshake, ShieldCheck, Stethoscope } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { LogoMark } from "../brand/logo";
import { cn } from "../ui/cn";
import { Kbd } from "../ui/kbd";
import { toast } from "../ui/toaster";
import { api, type StaffRole } from "./api";
import { CButton } from "./primitives";

const ROLES: Array<{ role: StaffRole; icon: typeof Stethoscope; defaultName: string; home: string }> = [
  { role: "clinician", icon: Stethoscope, defaultName: "Dr. Kavya Rao", home: "/clinic" },
  { role: "counselor", icon: HeartHandshake, defaultName: "Priya (counselor)", home: "/clinic" },
  { role: "admin", icon: Building2, defaultName: "Facility admin", home: "/clinic/audit" },
];

/** Prototype staff sign-in. Production uses hospital SSO (OIDC); see lib/rbac. */
export function ClinicLogin() {
  const tr = useTranslations("clinic.login");
  const params = useSearchParams();
  const [role, setRole] = React.useState<StaffRole>("clinician");
  const [name, setName] = React.useState("Dr. Kavya Rao");
  const [busy, setBusy] = React.useState(false);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    try {
      await api("/api/auth/demo", { method: "POST", body: JSON.stringify({ role, name: name.trim() || undefined }) });
      const next = params.get("next");
      const home = ROLES.find((r) => r.role === role)!.home;
      const safe = next && next.startsWith("/clinic") && !next.startsWith("/clinic/login") && role !== "admin" ? next : home;
      window.location.assign(safe);
    } catch (err) {
      toast.error(tr("failed"), { description: (err as Error).message });
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-4 py-10 text-[13px] text-ink">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklab,var(--mm-accent)_9%,transparent),transparent_70%)]"
      />
      <form onSubmit={submit} className="relative w-full max-w-[420px]">
        <div className="mb-8 flex items-center gap-2.5">
          <LogoMark size={26} />
          <div className="leading-tight">
            <div className="text-[14px] font-semibold">MindMom</div>
            <div className="text-[12px] text-ink-subtle">{tr("console")}</div>
          </div>
        </div>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">{tr("title")}</h1>
        <p className="mt-1 text-[13px] text-ink-muted">{tr("subtitle")}</p>

        <fieldset className="mt-6">
          <legend className="mb-2 text-[11px] font-medium uppercase tracking-[0.07em] text-ink-subtle">{tr("role")}</legend>
          <div className="flex flex-col gap-1.5" role="radiogroup">
            {ROLES.map((r, i) => {
              const on = role === r.role;
              return (
                <button
                  key={r.role}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  data-role={r.role}
                  onClick={() => {
                    setRole(r.role);
                    setName(r.defaultName);
                  }}
                  className={cn(
                    "flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-left ring-1 ring-inset transition-colors",
                    on ? "bg-surface-raised ring-accent/60" : "bg-surface ring-border hover:ring-border-strong/60",
                  )}
                >
                  <span className={cn("grid size-8 place-items-center rounded-[8px]", on ? "bg-accent-soft text-accent-soft-ink" : "bg-surface-sunken text-ink-subtle")}>
                    <r.icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-ink">{tr(`roles.${r.role}.name`)}</span>
                    <span className="block truncate text-[12px] text-ink-subtle">{tr(`roles.${r.role}.desc`)}</span>
                  </span>
                  <Kbd>{i + 1}</Kbd>
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="mt-4 flex flex-col gap-1.5">
          <span className="text-[11px] font-medium uppercase tracking-[0.07em] text-ink-subtle">{tr("name")}</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            className="h-9 rounded-[8px] bg-surface-sunken px-3 text-[13px] text-ink ring-1 ring-inset ring-border focus-visible:outline-none focus-visible:ring-focus"
          />
        </label>

        <CButton type="submit" variant="primary" size="md" className="mt-5 h-9 w-full" loading={busy} data-testid="login-submit">
          {tr("continue")} <ArrowRight />
        </CButton>

        <p className="mt-5 flex gap-2 rounded-[8px] bg-surface px-3 py-2.5 text-[12px] leading-[1.45] text-ink-muted ring-1 ring-inset ring-border">
          <ShieldCheck className="mt-px size-3.5 shrink-0 text-ink-subtle" aria-hidden />
          {tr("prototype")}
        </p>
      </form>
      <RoleKeys onPick={(r) => setRole(r)} />
    </div>
  );
}

function RoleKeys({ onPick }: { onPick: (r: StaffRole) => void }) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      const r = ROLES[Number(e.key) - 1];
      if (r) onPick(r.role);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onPick]);
  return null;
}
