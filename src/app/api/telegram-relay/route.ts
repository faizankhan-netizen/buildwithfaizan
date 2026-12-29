import { handleTelegramLinkCommand } from "@/lib/outreach-link";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET() {
  return Response.json({
    ok: true,
    configured: Boolean(process.env.APPS_SCRIPT_WEBHOOK_URL),
  });
}

export async function POST(request: Request) {
  const body = await request.text();

  try {
    if (await handleTelegramLinkCommand(body)) {
      return Response.json({ ok: true });
    }
  } catch (err) {
    console.error("telegram-relay: /link handling failed:", err);
  }

  const target = process.env.APPS_SCRIPT_WEBHOOK_URL?.trim();
  if (!target) {
    console.error("telegram-relay: missing APPS_SCRIPT_WEBHOOK_URL");
    return Response.json({ ok: false, error: "missing_target" });
  }

  try {
    const response = await fetch(target, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      redirect: "follow",
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(`telegram-relay: Apps Script responded ${response.status} ${detail}`);
    }
  } catch (err) {
    console.error("telegram-relay: forward failed:", err);
  }

  return Response.json({ ok: true });
}
