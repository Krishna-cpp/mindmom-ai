import { HelplinesConfig } from "@mindmom/shared";
import raw from "../../../../../config/helplines.json";
import { json } from "@/lib/http";

export const dynamic = "force-static";
const helplines = HelplinesConfig.parse(raw);

export function GET() {
  return json(helplines);
}
