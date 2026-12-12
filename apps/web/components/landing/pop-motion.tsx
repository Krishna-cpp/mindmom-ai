"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import Magnet from "./bits/Magnet";

export function usePopMotion() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: no-preference)");
    const update = () => setEnabled(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return enabled;
}

export function PopAction({ href, children }: { href: string; children: ReactNode }) {
  const enabled = usePopMotion();
  return <Magnet disabled={!enabled} maxOffset={2} padding={12} tilt={0} scale={1} spring={{ stiffness: 35, damping: 12, mass: 1 }}>
    <Link href={href} className="pop-pill pop-primary">{children} <span aria-hidden>↗</span></Link>
  </Magnet>;
}
