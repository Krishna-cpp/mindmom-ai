import * as React from "react";
import { cn } from "./cn";

const field =
  "w-full rounded-md bg-surface-raised px-4 text-callout text-ink ring-1 ring-inset ring-border-strong/50 transition-shadow placeholder:text-ink-subtle " +
  "hover:ring-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50 " +
  "aria-invalid:ring-2 aria-invalid:ring-honey-ink clinic:bg-surface-sunken";

/** Input — 52px tall on mother side for comfortable thumbs. */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn(field, "h-[52px]", className)} {...props} />;
});

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(field, "min-h-28 resize-y py-3.5 leading-relaxed", className)} {...props} />;
  },
);

/** Field — label + control + hint/error. Errors on the mother side use honey, never red. */
export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  htmlFor: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={htmlFor} className="text-subhead font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-footnote text-honey-ink">
          {error}
        </p>
      ) : hint ? (
        <p className="text-footnote text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}
