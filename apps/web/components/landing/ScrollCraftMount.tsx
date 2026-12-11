"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { usePopMotion } from "./pop-motion";

const LandingWorld = dynamic(() => import("@/components/three/LandingWorld"), {
  ssr: false,
  loading: () => <div className="team-lake-still" />,
});

type ScrollCraft = { mount: (root: Element) => { destroy: () => void } };
let engine: Promise<ScrollCraft> | undefined;

function loadEngine() {
  return engine ??= new Promise<ScrollCraft>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/scrollcraft/scrollcraft.js";
    script.onload = () => {
      const sc = (window as Window & { ScrollCraft?: ScrollCraft }).ScrollCraft;
      if (sc) resolve(sc);
      else reject(new Error("ScrollCraft unavailable"));
    };
    script.onerror = () => reject(new Error("Could not load ScrollCraft"));
    document.head.append(script);
  }).catch((error: unknown) => {
    engine = undefined;
    throw error;
  });
}

export function LandingScenes() {
  const anchor = useRef<HTMLDivElement>(null);
  const enabled = usePopMotion();

  useEffect(() => {
    const root = anchor.current?.closest(".landing-root");
    if (!root || !enabled) return;

    let active = true;
    let scene: ReturnType<ScrollCraft["mount"]> | undefined;
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/scrollcraft/scrollcraft.css";
    css.onload = () => {
      void loadEngine().then((sc) => {
        if (active) scene = sc.mount(root);
      }).catch(() => {
        css.remove();
      });
    };
    document.head.append(css);

    return () => {
      active = false;
      scene?.destroy();
      css.remove();
      document.documentElement.classList.remove("sc-ready");
    };
  }, [enabled]);

  return <div ref={anchor} aria-hidden><LandingWorld /></div>;
}
