import type { Metadata } from "next";
import { DesignGallery } from "@/components/gallery/gallery";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false },
};

export default function DesignPage() {
  return <DesignGallery />;
}
