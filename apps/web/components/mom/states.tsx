"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingAnnouncer, Skeleton, SkeletonCard, SkeletonChart } from "@/components/ui/skeleton";

/**
 * Loading placeholders shaped like the real screens, so nothing jumps when content arrives. The shimmer only runs
 * inside the mother shell (globals.css, gated by data-mm-motion) and never under reduced motion.
 */
export function HomeSkeleton({ label, variant = "column" }: { label?: string; variant?: "home" | "companion" | "column" }) {
  if (variant === "home") {
    return (
      <div className="px-4 py-5 sm:px-0 lg:px-6 lg:py-8" aria-busy>
        <LoadingAnnouncer label={label} />
        <div className="space-y-3 lg:grid lg:grid-cols-[1.4fr_1fr] lg:gap-6 lg:space-y-0">
          <div className="mm-glass rounded-[var(--mm-radius-xl)] p-5 lg:col-span-2 lg:px-10 lg:py-9">
            <Skeleton className="h-3 w-40 rounded-md" />
            <Skeleton className="mt-4 h-10 w-3/4 rounded-md lg:h-14" />
            <Skeleton className="mt-3 h-10 w-1/2 rounded-md lg:h-14" />
          </div>
          <div className="mm-glass flex min-h-[22rem] flex-col justify-center rounded-[var(--mm-radius-xl)] p-5 sm:min-h-[19rem] lg:min-h-[26rem] lg:px-10">
            <Skeleton className="h-3 w-32 rounded-md" />
            <Skeleton className="mt-4 h-8 w-4/5 rounded-md lg:h-10" />
            <Skeleton className="mt-8 h-14 w-full rounded-pill lg:max-w-md" />
          </div>
          <div className="space-y-3">
            <Skeleton className="hidden h-[11rem] w-full rounded-[var(--mm-radius-xl)] lg:block" />
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[76px] w-full rounded-md" />)}
          </div>
        </div>
      </div>
    );
  }
  if (variant === "companion") {
    return (
      <div className="px-4 py-5 lg:grid lg:grid-cols-[1.55fr_1fr] lg:gap-8 lg:px-6" aria-busy>
        <LoadingAnnouncer label={label} />
        <div className="flex flex-col items-center">
          <Skeleton className="h-8 w-40 rounded-md" />
          <Skeleton className="mt-8 aspect-square h-[min(60vh,560px)] max-w-full rounded-full" />
        </div>
        <div className="mt-6 space-y-3 lg:mt-16">
          <Skeleton className="h-28 w-full rounded-[var(--mm-radius-xl)]" />
          <Skeleton className="h-14 w-full rounded-pill" />
        </div>
      </div>
    );
  }
  return (
    <div className="px-4 pt-[calc(env(safe-area-inset-top)+64px)]" aria-busy>
      <LoadingAnnouncer label={label} />
      <Skeleton className="mx-1 h-10 w-3/4 rounded-md" />
      <Skeleton className="mx-1 mt-3 h-4 w-1/2 rounded-md" />
      <Skeleton className="mx-1 mt-12 h-8 w-4/5 rounded-md" />
      <Skeleton className="mt-8 h-16 w-full rounded-pill" />
      <Skeleton className="mt-10 h-[72px] w-full rounded-md" />
      <Skeleton className="mt-2 h-[72px] w-full rounded-md" />
    </div>
  );
}

export function ChartsSkeleton() {
  return (
    <div className="flex flex-col gap-4 px-4" aria-busy>
      <LoadingAnnouncer />
      <SkeletonChart height={150} />
      <SkeletonChart height={150} />
      <SkeletonCard />
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("common.states");
  const ta = useTranslations("common.actions");
  return (
    <div className="grid min-h-dvh place-items-center">
      <EmptyState
        title={t("error")}
        action={
          <Button variant="secondary" onClick={onRetry}>
            {ta("retry")}
          </Button>
        }
      />
    </div>
  );
}
