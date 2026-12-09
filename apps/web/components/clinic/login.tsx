"use client";

import { Building2, HeartHandshake, Stethoscope } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "../ui/cn";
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
      <form onSubmit={submit} className="w-full max-w-[380px] rounded-[12px] bg-surface p-6 ring-1 ring-border">
        <h1 className="text-[15px] font-semibold tracking-[-0.01em]">{tr("title")}</h1>
        <p className="mt-1 text-[13px] text-ink-muted">{tr("subtitle")}</p>

        <fieldset className="mt-5">
          <legend className="sr-only">{tr("role")}</legend>
          <div className="flex flex-col gap-1.5" role="radiogroup">
            {ROLES.map((r) => {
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
                    "flex flex-col rounded-[8px] px-3 py-2.5 text-left ring-1 ring-inset transition-colors duration-150",
                    on ? "bg-ink/[0.06] ring-accent" : "ring-border hover:bg-ink/[0.03]",
                  )}
                >
                  <span className="text-[13px] font-medium text-ink">{tr(`roles.${r.role}.name`)}</span>
                  <span className="truncate text-[13px] text-ink-subtle">{tr(`roles.${r.role}.desc`)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <CButton type="submit" variant="primary" size="md" className="mt-5 h-9 w-full" loading={busy} data-testid="login-submit">
          {tr("continue")}
        </CButton>
      </form>
      <RoleKeys onPick={(r) => {
        setRole(r);
        setName(ROLES.find((x) => x.role === r)!.defaultName);
      }} />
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
