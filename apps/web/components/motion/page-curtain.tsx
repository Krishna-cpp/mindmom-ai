"use client";

import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { useRouter } from "next/navigation";
import * as React from "react";
import { ease } from "./tokens";

type CurtainCtx = { navigate: (href: string) => void };
const Ctx = React.createContext<CurtainCtx | null>(null);

/**
 * PageCurtain — plum curtain with a small orb glow that wipes up between routes.
 *
 * 1) Wrap a subtree: <PageCurtainProvider>…</PageCurtainProvider>
 *    (plays a reveal on mount, so it also works as an entrance.)
 * 2) Navigate with the curtain: const { navigate } = useCurtain(); navigate("/mom")
 *    or use <CurtainLink href="/mom">…</CurtainLink>.
 * Reduced motion: a quick cross-fade instead of the wipe.
 */
export function PageCurtainProvider({ children, revealOnMount = true }: { children: React.ReactNode; revealOnMount?: boolean }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [phase, setPhase] = React.useState<"idle" | "cover" | "reveal">(revealOnMount ? "reveal" : "idle");

  React.useEffect(() => {
    if (phase !== "reveal") return;
    const t = window.setTimeout(() => setPhase("idle"), reduce ? 150 : 900);
    return () => window.clearTimeout(t);
  }, [phase, reduce]);

  const navigate = React.useCallback(
    (href: string) => {
      if (reduce) return router.push(href);
      setPhase("cover");
      window.setTimeout(() => router.push(href), 620);
    },
    [reduce, router],
  );

  return (
    <Ctx.Provider value={{ navigate }}>
      {children}
      <AnimatePresence>
        {phase !== "idle" && (
          <motion.div
            key={phase}
            aria-hidden
            className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
            initial={reduce ? { opacity: phase === "cover" ? 0 : 1 } : { clipPath: phase === "cover" ? "inset(100% 0 0 0)" : "inset(0 0 0 0)" }}
            animate={reduce ? { opacity: phase === "cover" ? 1 : 0 } : { clipPath: phase === "cover" ? "inset(0 0 0 0)" : "inset(0 0 100% 0)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.15 : 0.82, ease: ease.inOut, delay: phase === "reveal" && !reduce ? 0.08 : 0 }}
            style={{ background: "#2a1b2e" }}
          >
            <div
              className="absolute left-1/2 top-1/2 size-[40vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 blur-3xl"
              style={{ background: "radial-gradient(circle, #f2b59b 0%, #d9785a 40%, transparent 70%)" }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}

export function useCurtain() {
  const ctx = React.useContext(Ctx);
  const router = useRouter();
  return ctx ?? { navigate: (href: string) => router.push(href) };
}

/** Anchor that navigates through the curtain (falls back to a normal link without JS / modifier keys). */
export function CurtainLink({
  href,
  children,
  onClick,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { navigate } = useCurtain();
  return (
    <a
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(href);
      }}
      {...props}
    >
      {children}
    </a>
  );
}
