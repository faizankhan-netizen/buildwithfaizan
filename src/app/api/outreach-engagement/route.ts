import {
  ENGAGEMENT_CLICKS,
  ENGAGEMENT_SECTIONS,
  VISIT_COOKIE,
  buildEngagementText,
  clampDwellMs,
  sanitizeEngagementList,
  isIgnoredBrowser,
  shouldIgnoreOpen,
} from "@/lib/outreach";
import { sql } from "@/lib/db";
import { ensureSchema, sendTelegram } from "@/lib/outreach-track";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (
    isIgnoredBrowser(request) ||
    shouldIgnoreOpen(new Request(request.url, { method: "GET", headers: request.headers }))
  ) {
    return Response.json({ ok: true, ignored: true });
  }

  let body: unknown;
  try {
    const raw = await request.text();
    body = raw ? JSON.parse(raw) : {};
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const visitId = readVisitId(request, record.visitId);
  if (!visitId) return Response.json({ ok: true, ignored: true });

  try {
    await ensureSchema();
    const rows = await sql<{
      id: string;
      slug: string;
      channel: string | null;
      variant: string | null;
      summarized_at: string | null;
    }>("select id, slug, channel, variant, summarized_at from outreach_visits where id = $1", [visitId]);
    const visit = rows[0];
    if (!visit || visit.summarized_at) return Response.json({ ok: true, ignored: true });

    const sections = sanitizeEngagementList(record.sections, ENGAGEMENT_SECTIONS);
    const clicks = sanitizeEngagementList(record.clicks, ENGAGEMENT_CLICKS);
    const dwellMs = clampDwellMs(record.dwellMs);

    const updated = await sql<{ id: string }>(
      `update outreach_visits
       set summarized_at = now(), sections = $2, clicks = $3, dwell_ms = $4
       where id = $1 and summarized_at is null
       returning id`,
      [visitId, sections.join(","), clicks.join(","), dwellMs],
    );
    if (updated.length === 0) return Response.json({ ok: true, ignored: true });

    await sendTelegram(
      buildEngagementText({
        slug: visit.slug,
        channel: visit.channel,
        variant: visit.variant,
        sections,
        clicks,
        dwellMs,
      }),
    );
    return Response.json({ ok: true });
  } catch (error) {
    console.error("outreach: engagement failed", error);
    return Response.json({ ok: true });
  }
}

function readVisitId(request: Request, bodyId: unknown): string | null {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${VISIT_COOKIE}=([^;]+)`));
  const fromCookie = match?.[1] ? decodeURIComponent(match[1]) : "";
  const fromBody = typeof bodyId === "string" ? bodyId.trim() : "";
  const visitId = fromCookie || fromBody;
  return /^[0-9a-f-]{36}$/i.test(visitId) ? visitId : null;
}
