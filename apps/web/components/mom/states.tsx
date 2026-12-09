"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingAnnouncer, Skeleton, SkeletonCard, SkeletonChart } from "@/components/ui/skeleton";

export function HomeSkeleton({ label }: { label?: string }) {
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
