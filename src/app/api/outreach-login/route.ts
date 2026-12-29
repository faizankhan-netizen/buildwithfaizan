import { SESSION_COOKIE, outreachApiKey, sessionToken } from "@/lib/outreach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const expected = outreachApiKey();
  if (!expected) {
    return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  let key = "";
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await request.json().catch(() => null)) as { key?: unknown } | null;
    key = typeof body?.key === "string" ? body.key.trim() : "";
  } else {
    const form = await request.formData().catch(() => null);
    key = String(form?.get("key") ?? "").trim();
  }

  if (!key || key !== expected) {
    return new Response(null, {
      status: 303,
      headers: {
        Location: "/outreach?error=1",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return new Response(null, {
    status: 303,
    headers: {
      Location: "/outreach",
      "Set-Cookie": `${SESSION_COOKIE}=${sessionToken()}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax${secure}`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
