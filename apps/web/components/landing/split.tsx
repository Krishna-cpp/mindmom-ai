import * as React from "react";
import { cn } from "../ui/cn";

/** Parse a translation string with <em>…</em> tags into segments. */
export function parseEm(text: string): { text: string; em: boolean }[] {
  return text
    .split(/(<em>[\s\S]*?<\/em>)/g)
    .filter(Boolean)
    .map((part) => {
      const m = part.match(/^<em>([\s\S]*)<\/em>$/);
      return m ? { text: m[1], em: true } : { text: part, em: false };
    });
}

/**
 * SplitWords — renders text word-by-word for line-mask reveals.
 * mode="rise": each word slides up from a mask on load (pure CSS, staggered via --i; no JS needed).
 * mode="scrub": words start dim and are lit by GSAP ScrollTrigger (data-scrub-word).
 * <em> segments render in italic serif + accent.
 */
export function SplitWords({
  text,
  mode = "rise",
  className,
  emClassName,
  startIndex = 0,
  baseDelay = 0,
}: {
  text: string;
  mode?: "rise" | "scrub" | "none";
  className?: string;
  emClassName?: string;
  startIndex?: number;
  baseDelay?: number;
}) {
  let i = startIndex;
  return (
    <span className={className}>
      {parseEm(text).map((seg, si) =>
        seg.text.split(/(\s+)/).map((word, wi) => {
          if (!word) return null;
          if (/^\s+$/.test(word)) return <React.Fragment key={`${si}-${wi}`}> </React.Fragment>;
          const idx = i++;
          const inner = (
            <span
              className={cn(seg.em && cn("italic-display text-accent", emClassName))}
              data-scrub-word={mode === "scrub" ? "" : undefined}
            >
              {word}
            </span>
          );
          if (mode === "rise") {
            return (
              <span key={`${si}-${wi}`} className="mm-rise-mask">
                <span className="mm-rise" style={{ ["--i" as string]: idx, ["--d" as string]: `${baseDelay}s` }}>
                  {inner}
                </span>
              </span>
            );
          }
          return <React.Fragment key={`${si}-${wi}`}>{inner}</React.Fragment>;
        }),
      )}
    </span>
  );
}
