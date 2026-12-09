import { LavenderWorld } from "@/components/cinematic/world";

export function DawnBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0">
      <LavenderWorld variant="dawn" />
    </div>
  );
}
