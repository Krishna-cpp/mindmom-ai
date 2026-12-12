"use client";
/**
 * Floating glass dock: role-specific navigation. Desktop: floating translucent bar. Mobile: bottom dock + "More" sheet.
 * "Get help now" (mother/ASHA) is ALWAYS a direct dock button and is never placed inside "More".
 * Notifications, profile, switch demo role and logout live in the profile menu.
 */
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Activity, Bell, CalendarDays, ClipboardList, HandHeart, Heart, Home, LayoutGrid, LifeBuoy, LogOut,
  BookOpen, Flower2, Handshake, Settings, Shield, Sparkles, UserCog, Users, Wind,
} from "lucide-react";
import { cn } from "../ui/cn";

export type DockRole = "mother" | "clinician" | "counselor" | "asha" | "family" | "admin";
type Item = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; mobileOnly?: boolean };

const ITEMS: Record<DockRole, { main: Item[]; more?: Item[] }> = {
  mother: {
    main: [
      { href: "/mom", label: "Home", icon: Home },
      { href: "/mom/companion", label: "Companion", icon: Sparkles },
      { href: "/mom/checkin", label: "Check-in", icon: Heart },
    ],
    more: [
      { href: "/mom/mood", label: "Mood", icon: Heart },
      { href: "/mom/epds", label: "Weekly screening", icon: ClipboardList },
      { href: "/mom/garden", label: "Wellness garden", icon: Flower2 },
      { href: "/mom/wellness", label: "Wellness hub", icon: Wind },
      { href: "/mom/journal", label: "Journal", icon: BookOpen },
      { href: "/mom/support", label: "Talk to someone", icon: Handshake },
      { href: "/mom/privacy", label: "Privacy & settings", icon: Settings },
      { href: "/mom/insights", label: "Insights", icon: Activity, mobileOnly: true },
    ],
  },
  clinician: {
    main: [
      { href: "/clinic", label: "Queue", icon: LayoutGrid },
      { href: "/clinic/mothers", label: "Mothers", icon: Users },
      { href: "/clinic/appointments", label: "Appointments", icon: CalendarDays },
      { href: "/clinic/cohort", label: "Cohort", icon: Activity },
    ],
  },
  counselor: { main: [] },
  asha: { main: [{ href: "/asha", label: "Today", icon: Home }] },
  family: { main: [{ href: "/family", label: "Support", icon: HandHeart }] },
  admin: {
    main: [
      { href: "/admin", label: "Overview", icon: LayoutGrid },
      { href: "/admin/audit", label: "Audit log", icon: Shield },
    ],
  },
};
const INSIGHTS: Item = { href: "/mom/insights", label: "Insights", icon: Activity };
ITEMS.counselor = ITEMS.clinician;

export function Dock({ role, motherId, notifications = 0 }: { role: DockRole; motherId?: string | null; notifications?: number }) {
  const path = usePathname();
  const t = useTranslations("mom.trends");
  const routes = useTranslations("mom.more");
  const router = useRouter();
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const moreDialog = React.useRef<HTMLDialogElement>(null);
  const moreId = React.useId();
  const profileButton = React.useRef<HTMLButtonElement>(null);
  const profileId = React.useId();
  const { main, more = [] } = ITEMS[role];
  const showHelp = role === "mother" || role === "asha";
  const localized = (item: Item) => {
    const route = item.href.split("/").at(-1)!;
    if (route === "insights") return { ...item, label: t("title") };
    if (route === "mood") return { ...item, label: t("moodNav") };
    return role === "mother" && routes.has(route) ? { ...item, label: routes(route) } : item;
  };
  const helpHref = role === "mother" ? `/crisis?from=button${motherId ? `&m=${encodeURIComponent(motherId)}` : ""}` : "/crisis";
  const active = (href: string) => (href === "/mom" || href === "/clinic" || href === "/admin" ? path === href : path?.startsWith(href));

  const logout = async () => {
    await fetch("/api/auth/demo", { method: "DELETE" }).catch(() => {});
    router.push("/signin");
  };

  return (
    <>
      <nav
        aria-label="Main"
        className={cn(
          "mm-card fixed inset-x-1 bottom-3 z-50 flex items-center gap-0 rounded-[22px] px-1 py-1.5 sm:inset-x-auto sm:left-1/2 sm:top-4 sm:bottom-auto sm:-translate-x-1/2 sm:gap-1 sm:px-3",
          role === "mother" && "mm-mother-dock max-sm:grid max-sm:grid-cols-6 max-sm:[&_.mm-dock-btn]:w-full max-sm:[&_.mm-dock-btn]:px-0 max-sm:[&_.mm-dock-label]:whitespace-nowrap max-sm:[&_.mm-dock-label]:text-[9px] max-[359px]:[&_.mm-dock-label]:text-[8px] sm:w-max sm:max-w-[calc(100%-0.5rem)]",
        )}
        style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
      >
        {main.map((it) => (
          <DockLink key={it.href} item={it} active={!!active(it.href)} />
        ))}
        {role === "mother" && <DockLink item={localized(INSIGHTS)} active={!!active(INSIGHTS.href)} className="!hidden sm:!flex" />}
        {more.length > 0 && (
          <button type="button" className="mm-dock-btn" aria-haspopup="dialog" aria-expanded={moreOpen} aria-controls={moreId} onClick={() => {
            moreDialog.current?.showModal();
            setMoreOpen(true);
          }}>
            <LayoutGrid className="size-5" aria-hidden />
            <span className="mm-dock-label">More</span>
          </button>
        )}
        {showHelp && (
          <a href={helpHref} className="mm-safety-layer mm-dock-btn !bg-accent !text-accent-ink hover:!bg-accent-hover" aria-label="Get help now">
            <LifeBuoy className="size-5" aria-hidden />
            <span className="mm-dock-label">Get help</span>
          </a>
        )}
        <div className="relative sm:ml-1" onKeyDown={(event) => {
          if (event.key !== "Escape" || !menuOpen) return;
          event.stopPropagation();
          setMenuOpen(false);
          profileButton.current?.focus();
        }}>
          <button ref={profileButton} type="button" onClick={() => setMenuOpen((v) => !v)} className="mm-dock-btn" aria-controls={menuOpen ? profileId : undefined} aria-expanded={menuOpen} aria-label="Profile and notifications">
            <span className="relative">
              <UserCog className="size-5" aria-hidden />
              {notifications > 0 && <span className="absolute -right-1.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-[var(--mm-accent)] px-1 text-[10px] font-semibold text-[var(--mm-accent-ink)]">{notifications}</span>}
            </span>
            <span className="mm-dock-label">You</span>
          </button>
          {menuOpen && (
            <div id={profileId} className={cn("mm-card absolute bottom-14 right-0 z-50 w-56 rounded-2xl p-2 sm:bottom-auto sm:top-14", role === "mother" && "xl:left-full xl:right-auto xl:top-0 xl:ml-2")}>
              {notifications > 0 && (
                <p className="flex items-center gap-2 px-3 py-2 text-sm text-ink-muted"><Bell className="size-4" aria-hidden /> {notifications} new</p>
              )}
              <Link href="/signin#demo" className="mm-menu-item min-h-11">Switch demo role</Link>
              <button type="button" onClick={logout} className="mm-menu-item min-h-11 w-full text-left">
                <LogOut className="size-4" aria-hidden /> Log out
              </button>
            </div>
          )}
        </div>
      </nav>

      {more.length > 0 && (
        <dialog
          ref={moreDialog}
          id={moreId}
          aria-label="More"
          onClose={() => setMoreOpen(false)}
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
            if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) event.currentTarget.close();
          }}
          className="mm-card fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-[28px] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-ink backdrop:bg-[var(--mm-overlay)] sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[420px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[28px]"
        >
          <div className="grid grid-cols-2 gap-2">
            {more.map((it) => (
              <Link key={it.href} href={it.href} aria-current={active(it.href) ? "page" : undefined} onClick={() => moreDialog.current?.close()} className={cn("flex min-h-14 items-center gap-3 rounded-2xl px-4 text-[15px] font-medium hover:bg-[var(--mm-accent-soft)]", it.mobileOnly && "sm:hidden")}>
                <it.icon className="size-5 shrink-0 text-[var(--mm-accent)]" aria-hidden /> {localized(it).label}
              </Link>
            ))}
          </div>
          <button type="button" onClick={() => moreDialog.current?.close()} className="mt-3 min-h-11 w-full rounded-2xl text-sm text-ink-muted">Close</button>
        </dialog>
      )}
    </>
  );
}

function DockLink({ item, active, className }: { item: Item; active: boolean; className?: string }) {
  const Icon = item.icon;
  return (
    <Link href={item.href} aria-label={item.label} aria-current={active ? "page" : undefined} className={cn("mm-dock-btn", active && "mm-dock-active", className)}>
      <Icon className="size-5" aria-hidden />
      <span className="mm-dock-label">{item.label}</span>
    </Link>
  );
}
