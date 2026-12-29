import { companyMatchesSlug, notionToken } from "@/lib/outreach";

const DATABASE_ID = "44463c57-8683-814f-8418-ff4df6a56faa";
const NOTION_VERSION = "2022-06-28";

type NotionPage = {
  id: string;
  properties?: {
    Company?: { title?: Array<{ plain_text?: string }> };
    "Link Opens"?: { number?: number | null };
  };
};

export async function recordNotionOpen(slug: string, openedAt = new Date()): Promise<void> {
  const token = notionToken();
  if (!token) return;

  try {
    await ensureNotionProperties(token);
    const page = await findCompanyPage(token, slug);
    if (!page) return;

    const current = Number(page.properties?.["Link Opens"]?.number ?? 0);
    await notionFetch(token, `/v1/pages/${page.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        properties: {
          "Link Opens": { number: current + 1 },
          "Last Link Open": { date: { start: openedAt.toISOString() } },
        },
      }),
    });
  } catch (error) {
    console.error("outreach: Notion update skipped", error);
  }
}

async function ensureNotionProperties(token: string): Promise<void> {
  const database = (await notionFetch(token, `/v1/databases/${DATABASE_ID}`)) as {
    properties?: Record<string, unknown>;
  };
  const properties = database.properties ?? {};
  const missing: Record<string, unknown> = {};
  if (!properties["Link Opens"]) missing["Link Opens"] = { number: { format: "number" } };
  if (!properties["Last Link Open"]) missing["Last Link Open"] = { date: {} };
  if (Object.keys(missing).length === 0) return;
  await notionFetch(token, `/v1/databases/${DATABASE_ID}`, {
    method: "PATCH",
    body: JSON.stringify({ properties: missing }),
  });
}

async function findCompanyPage(token: string, slug: string): Promise<NotionPage | null> {
  let cursor: string | undefined;
  do {
    const payload = (await notionFetch(token, `/v1/databases/${DATABASE_ID}/query`, {
      method: "POST",
      body: JSON.stringify({
        page_size: 100,
        start_cursor: cursor,
      }),
    })) as { results?: NotionPage[]; has_more?: boolean; next_cursor?: string | null };

    for (const page of payload.results ?? []) {
      const company = (page.properties?.Company?.title ?? [])
        .map((part) => part.plain_text ?? "")
        .join("")
        .trim();
      if (companyMatchesSlug(company, slug)) return page;
    }

    cursor = payload.has_more ? payload.next_cursor ?? undefined : undefined;
  } while (cursor);

  return null;
}

async function notionFetch(token: string, path: string, init: RequestInit = {}): Promise<unknown> {
  const base = process.env.NOTION_API_BASE?.trim() || "https://api.notion.com";
  const response = await fetch(`${base.replace(/\/$/, "")}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Notion ${response.status} ${detail}`);
  }
  return response.json();
}
