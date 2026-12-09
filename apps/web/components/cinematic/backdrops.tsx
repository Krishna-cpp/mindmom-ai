/**
 * Photographic backdrops (Unsplash License; credited in the landing footer):
 * - hero:  "Photo of lake near trees", Jingwei Ke  → public/images/hero-lake-{768,1280,1920}.{avif,webp}
 * - sky:   "White cloud formations", Davies Designs Studio → public/images/sky-clouds-{1280,1920}.{avif,webp}
 * Variants are pre-encoded (originals kept next to them). Rendered as <picture> (AVIF first, WebP fallback) through
 * next/image's getImageProps; the hero is high priority and preloaded as AVIF only (browsers skip a preload whose
 * type they can't decode, so nothing downloads twice).
 */
import { getImageProps } from "next/image";
import { preload } from "react-dom";
import { cn } from "../ui/cn";

type Photo = { name: string; widths: number[]; w: number; h: number; alt: string };
const HERO: Photo = { name: "hero-lake", widths: [768, 1280, 1920], w: 1920, h: 1280, alt: "" };
const SKY: Photo = { name: "sky-clouds", widths: [1280, 1920], w: 1920, h: 1280, alt: "" };

const srcSet = (p: Photo, ext: "avif" | "webp") => p.widths.map((w) => `/images/${p.name}-${w}.${ext} ${w}w`).join(", ");

function Picture({ photo, priority, className, sizes = "100vw" }: { photo: Photo; priority?: boolean; className?: string; sizes?: string }) {
  const { props } = getImageProps({
    src: `/images/${photo.name}-${photo.widths.at(-1)}.webp`,
    alt: photo.alt,
    width: photo.w,
    height: photo.h,
    sizes,
    unoptimized: true, // already encoded at the right sizes
    priority,
  });
  if (priority) preload(`/images/${photo.name}-1920.avif`, { as: "image", type: "image/avif", imageSrcSet: srcSet(photo, "avif"), imageSizes: sizes, fetchPriority: "high" });
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet(photo, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(photo, "webp")} sizes={sizes} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- decorative, alt="" comes from props */}
      <img {...props} className={cn("h-full w-full object-cover", className)} />
    </picture>
  );
}

/** Full-bleed misty lake for the landing hero, with a dark scrim over the lower half for the headline. */
export function HeroPhoto() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-[#2a1d45]">
      <Picture photo={HERO} priority className="object-[50%_60%]" />
      <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#120a1ee6] via-[#21152f99] to-transparent" />
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#120a1e80] to-transparent" />
    </div>
  );
}

/**
 * Static pink-lavender clouds for sign-in, family and every mother page. Slightly darkened, then a plum → lavender
 * wash so glass cards and white text keep contrast. Fixed, no motion. Render it BEFORE a positioned content wrapper
 * (mother shell), or pass `-z-10` inside an `isolate` container (sign-in, family).
 */
export function SkyBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 overflow-hidden bg-[#cdbde6]", className)}>
      <Picture photo={SKY} />
      <div className="absolute inset-0 bg-[#2b1d40]/20" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#3a2858]/35 via-transparent to-[#cbb8ec]/30" />
    </div>
  );
}
