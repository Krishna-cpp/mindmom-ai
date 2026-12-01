import { ChevronRight } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { cn } from "../ui/cn";

/**
 * GroupedList + ListRow — iOS "inset grouped" settings list.
 *
 * <GroupedList header="Support" footer="Calls are free and confidential.">
 *   <ListRow icon={<Phone/>} title="Tele-MANAS" value={HELPLINES.teleManas.display} href={`tel:${HELPLINES.teleManas.tel}`} />
 *   <ListRow title="Language" value="हिन्दी" onClick={…} />
 * </GroupedList>
 */
export function GroupedList({
  header,
  footer,
  children,
  className,
}: {
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("px-4", className)}>
      {header && <h2 className="px-4 pb-2 text-footnote font-medium uppercase tracking-[0.06em] text-ink-muted">{header}</h2>}
      <ul className="overflow-hidden rounded-lg bg-surface-raised ring-1 ring-border/60 [&>li+li>*]:shadow-[inset_0_0.5px_0_var(--mm-border)] clinic:bg-surface">
        {children}
      </ul>
      {footer && <p className="px-4 pt-2 text-footnote text-ink-muted">{footer}</p>}
    </section>
  );
}

export function ListRow({
  icon,
  iconTone = "accent",
  title,
  subtitle,
  value,
  href,
  onClick,
  trailing,
  chevron,
}: {
  icon?: React.ReactNode;
  iconTone?: "accent" | "sage" | "lilac" | "honey" | "neutral";
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  value?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  trailing?: React.ReactNode;
  chevron?: boolean;
}) {
  const tones = {
    accent: "bg-accent-soft text-accent-soft-ink",
    sage: "bg-sage-soft text-sage-ink",
    lilac: "bg-lilac-soft text-lilac-ink",
    honey: "bg-honey-soft text-honey-ink",
    neutral: "bg-surface-sunken text-ink-muted",
  };
  const showChevron = chevron ?? !!(href || onClick);
  const inner = (
    <>
      {icon && (
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-[9px] [&_svg]:size-[18px]", tones[iconTone])}>
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-callout text-ink">{title}</span>
        {subtitle && <span className="block truncate text-footnote text-ink-muted">{subtitle}</span>}
      </span>
      {value && <span className="shrink-0 text-callout text-ink-muted">{value}</span>}
      {trailing}
      {showChevron && <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-subtle" />}
    </>
  );
  const cls =
    "flex min-h-[52px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors active:bg-ink/[0.05] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";
  return (
    <li>
      {href ? (
        <Link href={href} className={cls}>
          {inner}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={cls}>
          {inner}
        </button>
      ) : (
        <div className={cls}>{inner}</div>
      )}
    </li>
  );
}
