import { sql } from "@/lib/db";
import { bestOpenWindows, type OpenBucket } from "@/lib/outreach";
import { ensureSchema } from "@/lib/outreach-track";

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

  return {
    ok: true,
    sampleSize,
    bestWindows: bestOpenWindows(histogram),
    slugs: Object.fromEntries(
      opens.map((row) => [
        row.slug,
        {
          opens: Number(row.opens),
          lastOpen: row.last_open,
          distinctVisitors: Number(row.visitors),
        },
      ]),
    ),
  };
}
