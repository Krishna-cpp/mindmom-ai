"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as React from "react";
import { cn } from "./cn";

/**
 * Tabs — underline tabs (clinic detail panes). Radix semantics + arrow-key navigation.
 * <Tabs defaultValue="trend"><TabsList><TabsTrigger value="trend">Trend</TabsTrigger>…</TabsList><TabsContent value="trend">…</TabsContent></Tabs>
 * For 2–4 short options on the mother side, prefer <SegmentedControl />.
 */
export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }: React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn("flex gap-1 border-b border-border", className)} {...props} />;
}

export function TabsTrigger({ className, ...props }: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "relative -mb-px min-h-11 px-3 text-subhead font-medium text-ink-muted transition-colors hover:text-ink",
        "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-pill after:bg-transparent after:transition-colors",
        "data-[state=active]:text-ink data-[state=active]:after:bg-accent",
        "focus-visible:outline-2 focus-visible:outline-focus",
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("pt-5 outline-none", className)} {...props} />;
}
