import * as React from "react";
import { cn } from "./cn";

/** Base shimmer block. Shaped loaders below mirror real layouts so nothing jumps on load. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("skeleton-shimmer rounded-sm", className)} {...props} />;
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2.5", className)} aria-hidden>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className="h-3.5" style={{ width: i === lines - 1 ? "62%" : `${92 - i * 6}%` }} />
      ))}
    </div>
  );
}

export function SkeletonCircle({ size = 44, className }: { size?: number; className?: string }) {
  return <Skeleton className={cn("rounded-full", className)} style={{ width: size, height: size }} />;
}

/** List row: avatar + two lines + trailing chip (clinic queue, settings lists). */
export function SkeletonListRow({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 py-3", className)} aria-hidden>
      <SkeletonCircle size={40} />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-3.5 w-2/5" />
        <Skeleton className="h-3 w-3/5" />
      </div>
      <Skeleton className="h-6 w-16 rounded-pill" />
    </div>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-xl bg-surface p-5 ring-1 ring-border/70", className)} aria-hidden>
      <Skeleton className="mb-4 h-3 w-1/4" />
      <Skeleton className="mb-3 h-6 w-3/4" />
      <SkeletonText lines={2} />
    </div>
  );
}

/** Chart placeholder: soft band + baseline. */
export function SkeletonChart({ className, height = 160 }: { className?: string; height?: number }) {
  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-surface-sunken", className)} style={{ height }} aria-hidden>
      <div className="skeleton-shimmer absolute inset-x-4 top-1/3 h-1/3 rounded-pill opacity-70" />
      <div className="absolute inset-x-4 bottom-4 h-px bg-border" />
    </div>
  );
}

/** Screen-reader announcement to pair with skeletons. */
export function LoadingAnnouncer({ label = "Loading" }: { label?: string }) {
  return (
    <span role="status" className="sr-only">
      {label}
    </span>
  );
}
