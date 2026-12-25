import { mirrors } from "@/lib/live/cached";

export async function GET() {
  return Response.json(await mirrors(), { headers: { "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600" } });
}
