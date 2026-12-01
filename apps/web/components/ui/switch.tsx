"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import * as React from "react";
import { cn } from "./cn";

/**
 * Switch — iOS-proportioned (51×31) toggle on Radix (keyboard + a11y for free).
 * On: accent (mother) / accent (clinic). The thumb stretches slightly while pressed, like iOS.
 * Always pair with a visible label (`aria-labelledby` or wrap in <label>), or use <ToggleRow />.
 */
export const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(function Switch({ className, ...props }, ref) {
  return (
    <SwitchPrimitive.Root
      ref={ref}
      className={cn(
        "group relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-pill p-[2px]",
        "bg-ink/15 ring-1 ring-inset ring-border-strong/60 transition-colors duration-300 ease-out",
        "data-[state=checked]:bg-accent data-[state=checked]:ring-transparent",
        "clinic:bg-white/12",
        "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus",
        "disabled:cursor-not-allowed disabled:opacity-45",
        "before:absolute before:-inset-[7px]",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          "pointer-events-none block h-[27px] w-[27px] rounded-pill bg-white shadow-[0_3px_8px_rgba(0,0,0,0.15),0_1px_1px_rgba(0,0,0,0.16)]",
          "transition-[transform,width] duration-300 ease-spring motion-reduce:transition-none",
          "data-[state=checked]:translate-x-[20px]",
          "group-active:w-[31px] group-active:data-[state=checked]:translate-x-[16px]",
        )}
      />
    </SwitchPrimitive.Root>
  );
});
