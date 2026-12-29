import { authorizeOutreachApi, isValidSlug } from "@/lib/outreach";
import { loadOutreachStats } from "@/lib/outreach-stats";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!authorizeOutreachApi(request)) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const slug = new URL(request.url).searchParams.get("slug")?.trim().toLowerCase() ?? "";
  if (slug && !isValidSlug(slug)) {
    return Response.json({ ok: false, error: "invalid_slug" }, { status: 400 });
  }

  try {
    return Response.json(await loadOutreachStats(slug || undefined));
  } catch (error) {
    console.error("outreach: stats failed", error);
    return Response.json({ ok: false, error: "stats_unavailable" }, { status: 503 });
  }
}
