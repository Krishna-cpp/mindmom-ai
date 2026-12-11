import { useEffect, useState } from "react";
import { detectWebGL, getQuality, type Quality, type WebGLSupport } from "@/lib/webgl";

export function useSceneVisibility(visibleSections?: string) {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!element) return;
    const sections = visibleSections ? element.closest(".landing-root")?.querySelectorAll(visibleSections) : undefined;
    const targets = sections?.length ? Array.from(sections) : [element];
    const intersecting = new Set<Element>();
    const update = () => setVisible(intersecting.size > 0 && !document.hidden);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) intersecting.add(entry.target);
        else intersecting.delete(entry.target);
      }
      update();
    });
    targets.forEach((target) => observer.observe(target));
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [element, visibleSections]);

  return [setElement, visible] as const;
}

export function useSceneQuality(respectInAppMotion = false) {
  const [quality, setQuality] = useState<Quality | null>(null);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = matchMedia("(max-width: 767px)");
    const root = document.documentElement;
    let support: WebGLSupport | undefined;
    const update = () => {
      if (motion.matches || (respectInAppMotion && root.classList.contains("mm-reduced-motion"))) {
        setQuality(null);
        return;
      }
      support ??= detectWebGL();
      setQuality(support === "unavailable" ? null : getQuality(support));
    };
    const observer = respectInAppMotion ? new MutationObserver(update) : null;
    observer?.observe(root, { attributes: true, attributeFilter: ["class"] });
    motion.addEventListener("change", update);
    mobile.addEventListener("change", update);
    update();
    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", update);
      mobile.removeEventListener("change", update);
    };
  }, [respectInAppMotion]);

  return quality;
}
