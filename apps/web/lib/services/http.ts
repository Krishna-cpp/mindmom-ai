/** Shared client fetch helper for lib/services/*: typed JSON, consistent ServiceError. */
export class ServiceError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export async function api<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { ...(init?.json !== undefined ? { "content-type": "application/json" } : {}), ...(init?.headers ?? {}) },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ServiceError(res.status, (data as { error?: string } | null)?.error ?? `HTTP ${res.status}`, data);
  return data as T;
}

/** Source marker shown in the UI next to any non-real data. */
export type DataSource = "real" | "real-synthetic" | "mock";
