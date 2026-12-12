import Link from "next/link";
import type { ReactNode } from "react";

export function JudgePage({ title, detail, children }: { title: string; detail: string; children: ReactNode }) {
  return (
    <main data-theme="clinic" className="team-staff min-h-dvh px-4 py-6 sm:px-8 lg:py-10">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="Demo navigation" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-border pb-4 text-sm font-semibold text-accent">
          <Link className="inline-flex min-h-11 items-center" href="/">MindMom</Link>
          <Link className="inline-flex min-h-11 items-center" href="/demo">Live demo</Link>
          <Link className="inline-flex min-h-11 items-center" href="/demo/tour">Judge tour</Link>
          <Link className="inline-flex min-h-11 items-center" href="/evidence">Evidence</Link>
          <Link className="inline-flex min-h-11 items-center" href="/how-it-works">How it works</Link>
          <Link className="inline-flex min-h-11 items-center" href="/status">Feature status</Link>
        </nav>
        <header className="mb-6 mt-6">
          <h1 className="font-italic text-6xl leading-none text-ink sm:text-7xl">{title}</h1>
          <p className="mt-3 max-w-prose text-lg text-ink-muted">{detail}</p>
        </header>
        <div className="grid gap-5">{children}</div>
      </div>
    </main>
  );
}

export function ReportPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-6">
      <h2 className="mb-3 text-2xl font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function ReportTable({ caption, headings, rows }: { caption: string; headings: string[]; rows: Array<Array<string | number>> }) {
  return (
    <div className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-border focus-visible:outline-2 focus-visible:outline-focus" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-surface-sunken">
          <tr>{headings.map((heading) => <th key={heading} className="whitespace-nowrap px-3 py-2" scope="col">{heading}</th>)}</tr>
        </thead>
        <tbody>{rows.map(([label, ...values], index) => (
          <tr key={`${label}-${index}`} className="border-t border-border">
            <th scope="row" className="max-w-[22rem] whitespace-normal break-words px-3 py-2 font-medium [overflow-wrap:anywhere]">{label}</th>
            {values.map((value, i) => <td key={i} className="max-w-[38rem] whitespace-normal break-words px-3 py-2 tabular-nums [overflow-wrap:anywhere]">{value}</td>)}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
