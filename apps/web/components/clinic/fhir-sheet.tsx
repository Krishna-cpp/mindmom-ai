"use client";

import { Check, Copy, Send, ServerOff } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { Sheet } from "../ios/sheet";
import { cn } from "../ui/cn";
import { Skeleton } from "../ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { toast } from "../ui/toaster";
import { ApiError, api, useApi } from "./api";
import { CButton, ErrorBlock } from "./primitives";

interface BundleEntry {
  fullUrl?: string;
  resource: { resourceType: string; id?: string; code?: { text?: string; coding?: Array<{ code?: string; display?: string; system?: string }> }; status?: string; [k: string]: unknown };
  request?: { method: string; url: string };
}
interface FhirGet {
  bundle: { resourceType: "Bundle"; type: string; entry?: BundleEntry[] };
  fhirEnabled: boolean;
  baseUrl?: string;
}
interface FhirPost {
  ok: true;
  transaction: unknown;
  readBack: { patientId: string; resources: Array<{ resourceType: string; id: string }> };
}

/** FHIR R4 export: bundle JSON (copyable), resource list, and HAPI round-trip when enabled. */
export function FhirSheet({ motherId, open, onOpenChange }: { motherId: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const tr = useTranslations("clinic.fhir");
  const q = useApi<FhirGet>(open ? `/api/mothers/${motherId}/fhir` : null);
  const [sending, setSending] = React.useState(false);
  const [result, setResult] = React.useState<FhirPost | null>(null);
  const [sendErr, setSendErr] = React.useState<{ code: number; msg: string } | null>(null);
  const [copied, setCopied] = React.useState(false);
  const json = React.useMemo(() => (q.data ? JSON.stringify(q.data.bundle, null, 2) : ""), [q.data]);
  const entries = React.useMemo(() => q.data?.bundle.entry ?? [], [q.data]);
  const byType = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const e of entries) m.set(e.resource.resourceType, (m.get(e.resource.resourceType) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [entries]);

  const send = async () => {
    setSending(true);
    setSendErr(null);
    try {
      const r = await api<FhirPost>(`/api/mothers/${motherId}/fhir`, { method: "POST" });
      setResult(r);
      toast.success(tr("sent"), { description: tr("sentBody", { n: r.readBack.resources.length }) });
    } catch (e) {
      const err = e as ApiError;
      setSendErr({ code: err.status ?? 0, msg: String(err.details ?? err.code ?? err.message) });
    } finally {
      setSending(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error(tr("copyFailed"));
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side="right"
      title={tr("title")}
      description={tr("description")}
      className="max-w-[820px] sm:rounded-l-[12px] [&_h2]:!font-sans [&_h2]:!text-[16px] [&_h2]:!font-semibold"
    >
      {q.loading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-[420px] w-full" />
        </div>
      ) : q.error ? (
        <ErrorBlock title={tr("loadFailed")} detail={q.error.message} onRetry={() => void q.refetch()} />
      ) : q.data ? (
        <Tabs defaultValue="json">
          <TabsList className="text-[13px] [&>button]:min-h-9 [&>button]:text-[13px]">
            <TabsTrigger value="json">{tr("tabJson")}</TabsTrigger>
            <TabsTrigger value="resources">
              {tr("tabResources")} <span className="ml-1 font-mono text-[11px] text-ink-subtle">{entries.length}</span>
            </TabsTrigger>
            <TabsTrigger value="send">{tr("tabSend")}</TabsTrigger>
          </TabsList>

          <TabsContent value="json" className="pt-3">
            <div className="mb-2 flex items-center gap-2 text-[12px] text-ink-subtle">
              <span className="font-mono">Bundle · {q.data.bundle.type} · R4</span>
              <span className="font-mono">{(json.length / 1024).toFixed(1)} KB</span>
              <CButton size="xs" className="ml-auto" icon={copied ? <Check /> : <Copy />} onClick={copy}>
                {copied ? tr("copied") : tr("copy")}
              </CButton>
            </div>
            <JsonView text={json} />
          </TabsContent>

          <TabsContent value="resources" className="pt-3">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {byType.map(([type, n]) => (
                <span key={type} className="inline-flex h-6 items-center gap-1.5 rounded-[6px] px-2 font-mono text-[11.5px] text-ink-muted ring-1 ring-inset ring-border">
                  {type} <span className="text-ink-subtle">{n}</span>
                </span>
              ))}
            </div>
            <ul className="divide-y divide-border rounded-[8px] ring-1 ring-border">
              {entries.map((e, i) => (
                <li key={e.fullUrl ?? i} className="flex items-center gap-3 px-3 py-2 text-[12px]">
                  <span className="w-[150px] shrink-0 font-mono text-ink">{e.resource.resourceType}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-muted">{resourceSummary(e)}</span>
                  <span className="shrink-0 font-mono text-[11px] text-ink-subtle">{e.request?.method}</span>
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="send" className="pt-3">
            {!q.data.fhirEnabled || sendErr?.code === 409 ? (
              <div className="flex gap-3 rounded-[10px] bg-surface p-4 ring-1 ring-border">
                <ServerOff className="mt-0.5 size-4 shrink-0 text-ink-subtle" aria-hidden />
                <div className="text-[12.5px]">
                  <p className="font-medium text-ink">{tr("disabledTitle")}</p>
                  <p className="mt-1 text-ink-muted">{tr("disabledBody")}</p>
                  <p className="mt-2 font-mono text-[11.5px] text-ink-subtle">FHIR_ENABLED=true · FHIR_BASE_URL={q.data.baseUrl ?? "—"}</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 rounded-[10px] bg-surface p-4 ring-1 ring-border">
                  <div className="min-w-0 flex-1 text-[12.5px]">
                    <p className="font-medium text-ink">{tr("sendTitle")}</p>
                    <p className="mt-0.5 truncate font-mono text-[11.5px] text-ink-subtle">{q.data.baseUrl}</p>
                  </div>
                  <CButton variant="primary" size="md" icon={<Send />} loading={sending} onClick={send}>
                    {tr("send")}
                  </CButton>
                </div>
                {sendErr && <ErrorBlock title={tr("sendFailed", { code: sendErr.code })} detail={sendErr.msg} onRetry={send} />}
                {result && (
                  <div className="rounded-[10px] bg-surface p-4 ring-1 ring-border">
                    <p className="text-[12.5px] font-medium text-sage-ink">
                      {tr("readBack", { n: result.readBack.resources.length, id: result.readBack.patientId })}
                    </p>
                    <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[11.5px] text-ink-muted">
                      {result.readBack.resources.map((r) => (
                        <li key={`${r.resourceType}/${r.id}`} className="truncate">
                          {r.resourceType}/{r.id}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            <p className="mt-3 text-[11.5px] text-ink-subtle">{tr("pseudonymous")}</p>
          </TabsContent>
        </Tabs>
      ) : null}
    </Sheet>
  );
}

function resourceSummary(e: BundleEntry): string {
  const r = e.resource;
  const code = r.code?.text ?? r.code?.coding?.[0]?.display ?? r.code?.coding?.[0]?.code;
  const parts = [code, r.status, typeof r.effectiveDateTime === "string" ? r.effectiveDateTime.slice(0, 10) : null].filter(Boolean);
  return parts.join(" · ") || e.fullUrl || "";
}

/** Tiny JSON syntax highlighter (no dependency). */
function JsonView({ text }: { text: string }) {
  const html = React.useMemo(() => {
    const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return esc.replace(
      /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (m) => {
        let c = "text-tier-watch"; // number
        if (m.startsWith('"')) c = m.endsWith(":") ? "text-lilac-ink" : "text-sage-ink";
        else if (/true|false/.test(m)) c = "text-tier-elevated";
        else if (m === "null") c = "text-ink-subtle";
        return `<span class="${c}">${m}</span>`;
      },
    );
  }, [text]);
  return (
    <pre
      className={cn("max-h-[calc(100dvh-260px)] overflow-auto rounded-[8px] bg-surface-sunken p-3 font-mono text-[11.5px] leading-[1.55] text-ink-muted ring-1 ring-inset ring-border")}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
