"use client";

import * as React from "react";
import { cn } from "./ui/cn";

export type ThemeName = "mother" | "clinic";

const ThemeContext = React.createContext<ThemeName>("mother");

/** Current theme name (from the nearest <ThemeScope>). Defaults to "mother". */
export function useTheme() {
  return React.useContext(ThemeContext);
}

/**
 * ThemeScope — applies a theme to a subtree AND tells portaled components
 * (Dialog, Sheet, CommandPalette) which theme to render in.
 *
 *   <ThemeScope theme="clinic" className="min-h-dvh">…console…</ThemeScope>
 *
 * Route layouts for /clinic should wrap in theme="clinic"; /mom, /asha in "mother".
 */
export function ThemeScope({
  theme,
  className,
  children,
  as: Comp = "div",
  ...rest
}: {
  theme: ThemeName;
  className?: string;
  children: React.ReactNode;
  as?: keyof HTMLElementTagNameMap;
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <ThemeContext.Provider value={theme}>
      <Comp data-theme={theme} className={cn("bg-bg text-ink", className)} {...rest}>
        {children}
      </Comp>
    </ThemeContext.Provider>
  );
}

/** Re-applies the current theme inside a portal (internal helper for overlay components). */
export function PortalTheme({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <div data-theme={theme} style={{ display: "contents", background: "none" }}>
      {children}
    </div>
  );
}
