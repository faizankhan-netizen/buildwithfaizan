import { IGNORE_COOKIE, hasOutreachSession } from "@/lib/outreach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!hasOutreachSession(request)) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return new Response(null, {
    status: 303,
    headers: {
      Location: "/outreach",
      "Set-Cookie": `${IGNORE_COOKIE}=1; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
