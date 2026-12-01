"use client";

import * as React from "react";
import { ThemeScope, type ThemeName } from "../theme";
import { cn } from "../ui/cn";

/**
 * PhoneFrame — an iPhone-like device (393×852 logical) for the /demo split screen and marketing shots.
 * Content renders at real phone size inside a scroll container; the frame scales with `scale`
 * (or set `fit` to scale to the parent's height via CSS).
 *
 * <PhoneFrame theme="mother" label="Mother's phone" time="9:41">{children}</PhoneFrame>
 *
 * Children get a scrolling viewport (ref exposed via `viewportRef` so <LargeTitleHeader scrollContainer/>
 * and <TabBar position="absolute"/> work inside it).
 */
export function PhoneFrame({
  children,
  theme = "mother",
  label,
  time = "9:41",
  scale = 1,
  viewportRef,
  className,
  statusBarTone,
}: {
  children: React.ReactNode;
  theme?: ThemeName;
  label?: string;
  time?: string;
  scale?: number;
  viewportRef?: React.Ref<HTMLDivElement>;
  className?: string;
  statusBarTone?: "dark" | "light";
}) {
  const tone = statusBarTone ?? (theme === "clinic" ? "light" : "dark");
  return (
    <figure className={cn("relative inline-flex flex-col items-center gap-4", className)}>
      <div style={{ width: 393 * scale + 24 * scale, height: 852 * scale + 24 * scale }} className="relative shrink-0">
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{ transform: `scale(${scale})`, width: 417, height: 876 }}
        >
          {/* outer titanium band */}
          <div className="absolute inset-0 rounded-[68px] bg-[linear-gradient(145deg,#3a3540,#16141a_40%,#2b2830_70%,#0e0d10)] p-[3px] shadow-[0_50px_100px_-30px_rgba(42,27,46,0.55),0_30px_60px_-30px_rgba(0,0,0,0.5)]">
            <div className="h-full w-full rounded-[65px] bg-black p-[9px]">
              <ThemeScope
                theme={theme}
                className="relative h-full w-full overflow-hidden rounded-[56px] [transform:translateZ(0)]"
              >
                {/* status bar */}
                <div
                  className={cn(
                    "pointer-events-none absolute inset-x-0 top-0 z-50 flex h-[54px] items-center justify-between px-9 pt-1 text-[16px] font-semibold",
                    tone === "light" ? "text-white" : "text-[#1b1220]",
                  )}
                  aria-hidden
                >
                  <span className="tabular w-16 text-center">{time}</span>
                  <span className="flex items-center gap-1.5">
                    <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
                      <rect x="0" y="8" width="3" height="4" rx="1" />
                      <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
                      <rect x="10" y="3" width="3" height="9" rx="1" />
                      <rect x="15" y="0" width="3" height="12" rx="1" />
                    </svg>
                    <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
                      <path d="M8 2.5c2.2 0 4.2.9 5.7 2.3l1.2-1.2A9.7 9.7 0 0 0 8 .8 9.7 9.7 0 0 0 1.1 3.6l1.2 1.2A8 8 0 0 1 8 2.5Zm0 3.4c1.3 0 2.5.5 3.4 1.3l1.2-1.2A6.5 6.5 0 0 0 8 4.2 6.5 6.5 0 0 0 3.4 6l1.2 1.2c.9-.8 2.1-1.3 3.4-1.3Zm0 3.4c.4 0 .8.2 1.1.4L8 11 6.9 9.7c.3-.2.7-.4 1.1-.4Z" />
                    </svg>
                    <svg width="27" height="13" viewBox="0 0 27 13" fill="none">
                      <rect x="0.5" y="0.5" width="23" height="12" rx="3.8" stroke="currentColor" opacity="0.4" />
                      <rect x="2" y="2" width="18" height="9" rx="2.5" fill="currentColor" />
                      <path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="currentColor" opacity="0.45" />
                    </svg>
                  </span>
                </div>
                {/* dynamic island */}
                <div
                  className="pointer-events-none absolute left-1/2 top-[11px] z-50 h-[37px] w-[125px] -translate-x-1/2 rounded-pill bg-black"
                  aria-hidden
                />
                {/* viewport */}
                <div
                  ref={viewportRef}
                  className="scrollbar-none relative h-full w-full overflow-y-auto overscroll-contain pt-[54px]"
                  data-lenis-prevent
                >
                  {children}
                </div>
                {/* home indicator */}
                <div
                  className={cn(
                    "pointer-events-none absolute bottom-2 left-1/2 z-50 h-[5px] w-[139px] -translate-x-1/2 rounded-pill",
                    tone === "light" ? "bg-white/80" : "bg-[#1b1220]/85",
                  )}
                  aria-hidden
                />
              </ThemeScope>
            </div>
          </div>
          {/* side buttons */}
          <span className="absolute -left-[2px] top-[180px] h-[34px] w-[3px] rounded-l bg-[#2b2830]" aria-hidden />
          <span className="absolute -left-[2px] top-[240px] h-[64px] w-[3px] rounded-l bg-[#2b2830]" aria-hidden />
          <span className="absolute -left-[2px] top-[318px] h-[64px] w-[3px] rounded-l bg-[#2b2830]" aria-hidden />
          <span className="absolute -right-[2px] top-[260px] h-[100px] w-[3px] rounded-r bg-[#2b2830]" aria-hidden />
        </div>
      </div>
      {label && <figcaption className="text-footnote font-medium uppercase tracking-[0.1em] text-ink-muted">{label}</figcaption>}
    </figure>
  );
}
