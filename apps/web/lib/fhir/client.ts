/**
 * Minimal FHIR REST client (HAPI FHIR R4). Base URL from FHIR_BASE_URL.
 * Only pseudonymous synthetic data is ever sent to the public HAPI test server.
 */
const base = () => (process.env.FHIR_BASE_URL ?? "https://hapi.fhir.org/baseR4").replace(/\/$/, "");
export const fhirEnabled = () => process.env.FHIR_ENABLED === "true";
const ID_SYSTEM = "https://mindmom.example.org/fhir/pseudo-id";

async function call(path: string, init?: RequestInit) {
  const res = await fetch(`${base()}${path}`, {
    ...init,
    headers: { "content-type": "application/fhir+json", accept: "application/fhir+json", ...(init?.headers ?? {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`FHIR ${res.status}: ${JSON.stringify(body)?.slice(0, 300)}`);
  return body;
}

export async function postBundle(bundle: unknown) {
  return call("", { method: "POST", body: JSON.stringify(bundle) });
}

/** Round-trip read-back: everything referencing this pseudonymous patient. */
export async function readBack(pseudoId: string) {
  const patients = await call(`/Patient?identifier=${encodeURIComponent(`${ID_SYSTEM}|${pseudoId}`)}`);
  const pid = patients?.entry?.[0]?.resource?.id;
  if (!pid) return { patientId: null, resources: [] };
  const everything = await call(`/Patient/${pid}/$everything?_count=200`);
  return { patientId: pid, resources: (everything?.entry ?? []).map((e: { resource: unknown }) => e.resource) };
}

export async function deleteFhirForMother(pseudoId: string): Promise<number> {
  if (!fhirEnabled()) return 0;
  const { patientId, resources } = await readBack(pseudoId);
  if (!patientId) return 0;
  let n = 0;
  // Delete dependents first, then the Patient.
  for (const r of resources as Array<{ resourceType: string; id: string }>) {
    if (r.resourceType === "Patient") continue;
    await call(`/${r.resourceType}/${r.id}`, { method: "DELETE" }).then(() => n++).catch(() => {});
  }
  await call(`/Patient/${patientId}`, { method: "DELETE" }).then(() => n++).catch(() => {});
  return n;
}
