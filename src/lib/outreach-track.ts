import { sql } from "@/lib/db";
import {
  ALERT_WINDOW_MS,
  GLOBAL_ALERT_LIMIT,
  SLUG_ALERT_LIMIT,
  buildAlertText,
  clientIp,
  deviceType,
  formatLocation,
  hashSalt,
  landsOnPortfolio,
  readGeo,
  telegramBotToken,
  telegramChatId,
  visitorHash,
  type OutreachVariant,
} from "@/lib/outreach";
import { recordNotionOpen } from "@/lib/outreach-notion";
import { OUTREACH_SCHEMA_SQL } from "@/lib/outreach-schema";

const schemaState = globalThis as unknown as { outreachSchema?: Promise<void> };

export async function trackOutreachOpen(input: {
  request: Request;
  slug: string;
  variant: OutreachVariant;
  project?: string;
  channel?: string | null;
  destination: string;
  visitId?: string | null;
}): Promise<void> {
  try {
    await ensureSchema();
    const headers = input.request.headers;
    const userAgent = headers.get("user-agent") ?? "";
    const hash = visitorHash(clientIp(headers), userAgent, hashSalt());
    const claimed = await claimVisit(input.slug, hash);
    if (!claimed) return;

    const geo = readGeo(headers);
    const device = deviceType(userAgent);
    const inserted = await sql<{ id: string | number }>(
      `insert into outreach_opens (slug, variant, visitor_hash, city, country, device, channel, destination)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       returning id`,
      [
        input.slug,
        input.variant,
        hash,
        geo.city || null,
        geo.country || null,
        device,
        input.channel || null,
        input.project || input.variant,
      ],
    );
    const openId = inserted[0]?.id;
    if (openId == null) return;

    const opensToday = await countOpensToday(input.slug);
    const newCity = await isNewCity(input.slug, geo.city, openId);
    const distinctVisitors = await countDistinctVisitors(input.slug);
    const spread = distinctVisitors >= 2;
    if (
      input.visitId &&
      landsOnPortfolio(input.destination, input.request.url, headers.get("host"))
    ) {
      await createVisit({
        id: input.visitId,
        openId,
        slug: input.slug,
        hash,
        channel: input.channel,
        variant: input.variant,
        destination: input.project || input.variant,
      });
    }

    await recordNotionOpen(input.slug);

    if (await allowAlert(input.slug)) {
      await sendTelegram(
        buildAlertText({
          slug: input.slug,
          variant: input.variant,
          project: input.project,
          channel: input.channel,
          location: formatLocation(geo),
          device,
          opensToday,
          newCity,
          spread,
          distinctVisitors,
        }),
      );
    }

  } catch (error) {
    console.error("outreach: tracking failed", error);
  }
}

export async function ensureSchema(): Promise<void> {
  schemaState.outreachSchema ??= applySchema().catch((error: unknown) => {
    schemaState.outreachSchema = undefined;
    throw error;
  });
  await schemaState.outreachSchema;
}

async function applySchema(): Promise<void> {
  const statements = OUTREACH_SCHEMA_SQL.split(";")
    .map((part) => part.trim())
    .filter(Boolean);
  for (const statement of statements) {
    await sql(statement);
  }
}

async function claimVisit(slug: string, hash: string): Promise<boolean> {
  const rows = await sql<{ slug: string }>(
    `insert into outreach_dedupe (slug, visitor_hash, last_open_at)
     values ($1, $2, now())
     on conflict (slug, visitor_hash) do update
       set last_open_at = now()
       where outreach_dedupe.last_open_at < now() - interval '5 minutes'
     returning slug`,
    [slug, hash],
  );
  return rows.length > 0;
}

async function countOpensToday(slug: string): Promise<number> {
  const rows = await sql<{ count: string | number }>(
    `select count(*)::int as count
     from outreach_opens
     where slug = $1
       and (created_at at time zone 'Asia/Kolkata')::date
         = (now() at time zone 'Asia/Kolkata')::date`,
    [slug],
  );
  return Number(rows[0]?.count ?? 0);
}

async function countDistinctVisitors(slug: string): Promise<number> {
  const rows = await sql<{ count: string | number }>(
    `select count(distinct visitor_hash)::int as count
     from outreach_opens
     where slug = $1
       and created_at >= now() - interval '3 days'`,
    [slug],
  );
  return Number(rows[0]?.count ?? 0);
}

async function isNewCity(slug: string, city: string, openId: string | number): Promise<boolean> {
  if (!city) return false;
  const prior = await sql<{ id: string | number }>(
    `select id from outreach_opens
     where slug = $1 and city = $2 and id <> $3
     limit 1`,
    [slug, city, openId],
  );
  if (prior.length > 0) return false;
  const anyPrior = await sql<{ id: string | number }>(
    `select id from outreach_opens where slug = $1 and id <> $2 limit 1`,
    [slug, openId],
  );
  return anyPrior.length > 0;
}

async function createVisit(input: {
  id: string;
  openId: string | number;
  slug: string;
  hash: string;
  channel?: string | null;
  variant: string;
  destination: string;
}): Promise<void> {
  await sql(
    `insert into outreach_visits (id, open_id, slug, visitor_hash, channel, variant, destination)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (id) do nothing`,
    [input.id, input.openId, input.slug, input.hash, input.channel || null, input.variant, input.destination],
  );
}

async function allowAlert(slug: string): Promise<boolean> {
  const windowId = Math.floor(Date.now() / ALERT_WINDOW_MS);
  const globalHits = await bumpBucket(`global:${windowId}`);
  if (globalHits > GLOBAL_ALERT_LIMIT) return false;
  const slugHits = await bumpBucket(`slug:${slug}:${windowId}`);
  return slugHits <= SLUG_ALERT_LIMIT;
}

async function bumpBucket(bucket: string): Promise<number> {
  const rows = await sql<{ hits: string | number }>(
    `insert into outreach_alert_windows (bucket, hits, window_started_at)
     values ($1, 1, now())
     on conflict (bucket) do update
       set hits = outreach_alert_windows.hits + 1
     returning hits`,
    [bucket],
  );
  return Number(rows[0]?.hits ?? 0);
}

export async function sendTelegram(text: string): Promise<void> {
  const token = telegramBotToken();
  if (!token) {
    console.error("outreach: missing TELEGRAM_BOT_TOKEN");
    return;
  }

  const apiBase = process.env.TELEGRAM_API_BASE?.trim() || "https://api.telegram.org";
  const response = await fetch(`${apiBase.replace(/\/$/, "")}/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: telegramChatId(),
      text,
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(4000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(`outreach: Telegram responded ${response.status} ${detail}`);
  }
}
