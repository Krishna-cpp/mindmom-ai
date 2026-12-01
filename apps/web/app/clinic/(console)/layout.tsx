import { ClinicShell } from "@/components/clinic/shell";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return <ClinicShell>{children}</ClinicShell>;
}
