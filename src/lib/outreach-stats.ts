import { sql } from "@/lib/db";
import { bestOpenWindows, type OpenBucket } from "@/lib/outreach";
import { ensureSchema } from "@/lib/outreach-track";

export async function registerOutreachSlug(slug: string, company?: string) {
  await ensureSchema();
  await sql(
    `insert into outreach_registered (slug, company, registered_at)
     values ($1, $2, now())
     on conflict (slug) do update
       set company = coalesce(excluded.company, outreach_registered.company)`,
    [slug, company?.trim() || null],
  );
}

export async function loadOutreachStats(slug?: string) {
  await ensureSchema();

  const slugFilter = slug?.trim().toLowerCase() || "";
  const opens = await sql<{
    slug: string;
    opens: string | number;
    last_open: string;
    visitors: string | number;
  }>(
    slugFilter
      ? `select slug,
                count(*)::int as opens,
                max(created_at) as last_open,
                count(distinct visitor_hash)::int as visitors
         from outreach_opens
         where slug = $1
         group by slug`
      : `select slug,
                count(*)::int as opens,
                max(created_at) as last_open,
                count(distinct visitor_hash)::int as visitors
         from outreach_opens
         group by slug
         order by max(created_at) desc
         limit 200`,
    slugFilter ? [slugFilter] : [],
  );

  const channelRows = await sql<{ slug: string; channel: string | null; opens: string | number }>(
    `select slug, channel, count(*)::int as opens
     from outreach_opens
     group by slug, channel`,
  );
  const destinationRows = await sql<{ slug: string; destination: string | null; opens: string | number }>(
    `select slug, destination, count(*)::int as opens
     from outreach_opens
     group by slug, destination`,
  );
  const engagementRows = await sql<{
    slug: string;
    visits: string | number;
    avg_dwell: string | number | null;
  }>(
    `select slug,
            count(*)::int as visits,
            avg(dwell_ms)::int as avg_dwell
     from outreach_visits
     where summarized_at is not null
     group by slug`,
  );
  const registeredRows = await sql<{ slug: string; company: string | null; registered_at: string }>(
    `select slug, company, registered_at from outreach_registered order by registered_at desc`,
  );

  const buckets = await sql<{ weekday: string | number; hour: string | number; opens: string | number }>(
    `select extract(dow from created_at at time zone 'Asia/Kolkata')::int as weekday,
            extract(hour from created_at at time zone 'Asia/Kolkata')::int as hour,
            count(*)::int as opens
     from outreach_opens
     group by 1, 2`,
  );

  const histogram: OpenBucket[] = buckets.map((row) => ({
    weekday: Number(row.weekday),
    hour: Number(row.hour),
    opens: Number(row.opens),
  }));
  const sampleSize = histogram.reduce((sum, bucket) => sum + bucket.opens, 0);

  const channelsBySlug = groupCounts(channelRows, "channel");
  const destinationsBySlug = groupCounts(destinationRows, "destination");
  const engagementBySlug = Object.fromEntries(
    engagementRows.map((row) => [
      row.slug,
      { visits: Number(row.visits), avgDwellMs: Number(row.avg_dwell ?? 0) },
    ]),
  );

  const slugs = Object.fromEntries(
    opens.map((row) => [
      row.slug,
      {
        opens: Number(row.opens),
        lastOpen: row.last_open,
        distinctVisitors: Number(row.visitors),
        channels: channelsBySlug[row.slug] ?? {},
        destinations: destinationsBySlug[row.slug] ?? {},
        engagement: engagementBySlug[row.slug] ?? { visits: 0, avgDwellMs: 0 },
      },
    ]),
  );

  return {
    ok: true,
    sampleSize,
    bestWindows: bestOpenWindows(histogram),
    slugs,
    registered: Object.fromEntries(registeredRows.map((row) => [row.slug, row.registered_at])),
    totals: {
      opens: sampleSize,
      byChannel: sumCounts(channelRows, "channel"),
      byProject: sumCounts(destinationRows, "destination"),
    },
  };
}

function groupCounts(
  rows: Array<{ slug: string; opens: string | number } & Record<string, string | number | null>>,
  key: "channel" | "destination",
) {
  const grouped: Record<string, Record<string, number>> = {};
  for (const row of rows) {
    const label = String(row[key] || "unknown");
    grouped[row.slug] ??= {};
    grouped[row.slug][label] = Number(row.opens);
  }
  return grouped;
}

function sumCounts(
  rows: Array<{ opens: string | number } & Record<string, string | number | null>>,
  key: "channel" | "destination",
) {
  const totals: Record<string, number> = {};
  for (const row of rows) {
    const label = String(row[key] || "unknown");
    totals[label] = (totals[label] ?? 0) + Number(row.opens);
  }
  return totals;
}
