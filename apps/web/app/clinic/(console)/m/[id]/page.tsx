import { MotherDetail } from "@/components/clinic/mother-detail";

export const metadata = { title: "Mother" };

export default async function MotherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MotherDetail motherId={id} variant="page" />;
}
