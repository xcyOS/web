import { live } from "@/lib/live/cached";

export async function GET() {
  return Response.json(await live(), { headers: { "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=600" } });
}
