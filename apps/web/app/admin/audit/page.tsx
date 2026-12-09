import { redirect } from "next/navigation";

/** The full, hash-chain-verified audit log lives in the console (admin has audit:read there). */
export default function AdminAudit() {
  redirect("/clinic/audit");
}
