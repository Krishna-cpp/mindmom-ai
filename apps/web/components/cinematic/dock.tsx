"use client";
/**
 * Floating glass dock: role-specific navigation. Desktop: floating translucent bar. Mobile: bottom dock + "More" sheet.
 * "Get help now" (mother/ASHA) is ALWAYS a direct dock button and is never placed inside "More".
 * Notifications, profile, switch demo role and logout live in the profile menu.
 */
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity, Bell, BookOpen, CalendarDays, ClipboardList, Flower2, HandHeart, Heart, Home, LayoutGrid, LifeBuoy, LogOut,
  MessageCircle, Settings, Shield, Sparkles, UserCog, Users, Wind,
} from "lucide-react";
import { cn } from "../ui/cn";

export type DockRole = "mother" | "clinician" | "counselor" | "asha" | "family" | "admin";
type Item = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

const ITEMS: Record<DockRole, { main: Item[]; more?: Item[] }> = {
  mother: {
    main: [
      { href: "/mom", label: "Home", icon: Home },
      { href: "/mom/companion", label: "Companion", icon: Sparkles },
      { href: "/mom/checkin", label: "Check-in", icon: Heart },
      { href: "/mom/insights", label: "Insights", icon: Activity },
    ],
    more: [
      { href: "/mom/mood", label: "Mood", icon: Heart },
      { href: "/mom/epds", label: "Weekly screening", icon: ClipboardList },
      { href: "/mom/garden", label: "Wellness garden", icon: Flower2 },
      { href: "/mom/wellness", label: "Wellness hub", icon: Wind },
      { href: "/mom/journal", label: "Journal", icon: BookOpen },
      { href: "/mom/support", label: "Talk to someone", icon: MessageCircle },
      { href: "/mom/privacy", label: "Privacy & settings", icon: Settings },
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
ITEMS.counselor = ITEMS.clinician;

export function Dock({ role, motherId, notifications = 0, dark }: { role: DockRole; motherId?: string | null; notifications?: number; dark?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const { main, more = [] } = ITEMS[role];
  const showHelp = role === "mother" || role === "asha";
  const helpHref = role === "mother" && motherId ? `/crisis?from=button&m=${motherId}` : "/crisis";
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
          "mm-glass fixed inset-x-3 bottom-3 z-50 flex items-center gap-1 rounded-[22px] px-2 py-1.5 sm:inset-x-auto sm:left-1/2 sm:top-4 sm:bottom-auto sm:-translate-x-1/2 sm:px-3",
          dark && "[--mm-glass:#1b1328d9]",
        )}
        style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
      >
        {main.map((it) => (
          <DockLink key={it.href} item={it} active={!!active(it.href)} />
        ))}
        {more.length > 0 && (
          <button type="button" onClick={() => setMoreOpen(true)} className="mm-dock-btn" aria-haspopup="dialog" aria-expanded={moreOpen}>
            <LayoutGrid className="size-5" aria-hidden />
            <span className="mm-dock-label">More</span>
          </button>
        )}
        {showHelp && (
          <Link href={helpHref} className="mm-safety-layer mm-dock-btn bg-[var(--mm-accent)] !text-[var(--mm-accent-ink)]" aria-label="Get help now">
            <LifeBuoy className="size-5" aria-hidden />
            <span className="mm-dock-label">Get help</span>
          </Link>
        )}
        <div className="relative ml-1">
          <button type="button" onClick={() => setMenuOpen((v) => !v)} className="mm-dock-btn" aria-haspopup="menu" aria-expanded={menuOpen} aria-label="Profile and notifications">
            <span className="relative">
              <UserCog className="size-5" aria-hidden />
              {notifications > 0 && <span className="absolute -right-1.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-[var(--mm-accent)] px-1 text-[10px] font-semibold text-[var(--mm-accent-ink)]">{notifications}</span>}
            </span>
            <span className="mm-dock-label">You</span>
          </button>
          {menuOpen && (
            <div role="menu" className="mm-glass absolute bottom-14 right-0 z-50 w-56 rounded-2xl p-2 sm:bottom-auto sm:top-14">
              {notifications > 0 && (
                <p className="flex items-center gap-2 px-3 py-2 text-sm text-ink-muted"><Bell className="size-4" aria-hidden /> {notifications} new</p>
              )}
              <Link role="menuitem" href="/signin#demo" className="mm-menu-item">Switch demo role</Link>
              <button role="menuitem" type="button" onClick={logout} className="mm-menu-item w-full text-left">
                <LogOut className="size-4" aria-hidden /> Log out
              </button>
            </div>
          )}
        </div>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-[var(--mm-overlay)] sm:items-center sm:justify-center" onClick={() => setMoreOpen(false)}>
          <div role="dialog" aria-label="More" className="mm-glass mm-enter w-full rounded-t-[28px] p-4 sm:w-[420px] sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
            <div className="grid grid-cols-2 gap-2">
              {more.map((it) => (
                <Link key={it.href} href={it.href} onClick={() => setMoreOpen(false)} className="flex min-h-14 items-center gap-3 rounded-2xl px-4 text-[15px] font-medium hover:bg-[var(--mm-accent-soft)]">
                  <it.icon className="size-5 text-[var(--mm-accent)]" /> {it.label}
                </Link>
              ))}
            </div>
            <button type="button" onClick={() => setMoreOpen(false)} className="mt-3 min-h-11 w-full rounded-2xl text-sm text-ink-muted">Close</button>
          </div>
        </div>
      )}
    </>
  );
}

function DockLink({ item, active }: { item: Item; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link href={item.href} aria-current={active ? "page" : undefined} className={cn("mm-dock-btn", active && "mm-dock-active")}>
      <Icon className="size-5" aria-hidden />
      <span className="mm-dock-label">{item.label}</span>
    </Link>
  );
}
