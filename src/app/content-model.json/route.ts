import { buildContentModel } from "@/data/content-model";

/** The content model as a static JSON file (used by the preview build and, later, by the real admin API). */
export const dynamic = "force-static";
export function GET() {
  return Response.json(buildContentModel());
}
