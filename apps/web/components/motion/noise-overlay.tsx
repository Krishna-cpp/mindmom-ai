/** NoiseOverlay: removed in the redesign (no grain). Kept as a no-op so existing imports compile until callers are cleaned up. */
export function NoiseOverlay(_props: { position?: "fixed" | "absolute"; opacity?: number }) {
  return null;
}
