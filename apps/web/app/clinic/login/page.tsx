import { Suspense } from "react";
import { ClinicLogin } from "@/components/clinic/login";

export const metadata = { title: "Staff sign-in" };

export default function ClinicLoginPage() {
  return (
    <Suspense>
      <ClinicLogin />
    </Suspense>
  );
}
