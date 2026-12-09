"use client";

import { ExternalLink, RotateCw } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "@/components/ui/cn";

/** Same-origin iframe of the clinician console (shares the staff cookie). Falls back gracefully if the page 404s. */
export function ClinicFrame({ motherId, nonce }: { motherId: string | null; nonce: number }) {
  const t = useTranslations("demo.clinic");
  const [tab, setTab] = React.useState<"detail" | "queue">("detail");
  const src = tab === "detail" && motherId ? `/clinic/m/${motherId}?embed=1` : "/clinic?embed=1";
  const [ok, setOk] = React.useState<boolean | null>(null);
  const [reload, setReload] = React.useState(0);

  React.useEffect(() => {
    let alive = true;
    setOk(null);
    fetch(src, { method: "GET", headers: { accept: "text/html" } })
      .then((r) => alive && setOk(r.ok))
      .catch(() => alive && setOk(false));
    return () => {
      alive = false;
    };
  }, [src, nonce, reload]);

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] ring-1 ring-border" aria-label={t("title")}>
      <header className="flex items-center gap-1 border-b border-border px-2 py-1.5">
        {(["detail", "queue"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            aria-pressed={tab === k}
            className={cn(
              "rounded-md px-2.5 py-1 text-[13px] transition-colors duration-150",
              tab === k ? "bg-ink/[0.07] text-ink" : "text-ink-muted hover:text-ink",
            )}
          >
            {t(k)}
          </button>
        ))}
        <span className="ml-2 truncate font-mono text-[12px] text-ink-subtle">{src.replace("?embed=1", "")}</span>
        <span className="flex-1" />
        <button type="button" onClick={() => setReload((n) => n + 1)} className="grid size-8 place-items-center rounded-md text-ink-muted hover:text-ink" aria-label={t("reload")}>
          <RotateCw className="size-3.5" />
        </button>
        <a href={src.replace("?embed=1", "")} target="_blank" rel="noreferrer" className="grid size-8 place-items-center rounded-md text-ink-muted hover:text-ink" aria-label={t("open")}>
          <ExternalLink className="size-3.5" />
        </a>
      </header>
      <div className="relative min-h-[440px] flex-1 overflow-hidden bg-bg">
        {ok === false ? (
          <div className="grid h-full place-items-center p-8 text-center">
            <div>
              <p className="text-[15px] font-semibold text-ink">{t("unavailable")}</p>
              <p className="mt-1 text-[13px] text-ink-muted">{t("unavailableBody")}</p>
            </div>
          </div>
        ) : (
          // Render at 125% size then scale to 80%, so the console's desktop layout fits the pane.
          <iframe
            key={`${src}-${nonce}-${reload}`}
            src={src}
            title={t("title")}
            className="absolute left-0 top-0 origin-top-left border-0"
            style={{ width: "125%", height: "125%", transform: "scale(0.8)" }}
          />
        )}
      </div>
    </section>
  );
}
