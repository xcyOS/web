import { commitDiff } from "@/lib/live/cached";

export async function GET(_: Request, { params }: RouteContext<"/api/commit/[sha]">) {
  const { sha } = await params;
  if (!/^[0-9a-f]{40}$/.test(sha)) return new Response("not a commit id", { status: 400 });
  try {
    const d = await commitDiff(sha);
    if (!d) return new Response("not a commit of main", { status: 404 });
    return new Response(d.text, { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Cut": d.cut ? "1" : "0", "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable" } });
  } catch {
    return new Response("GitHub did not answer", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
