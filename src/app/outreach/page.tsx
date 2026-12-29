import type { Metadata } from "next";
import { cookies } from "next/headers";
import { IGNORE_COOKIE, SESSION_COOKIE, sessionToken } from "@/lib/outreach";
import { loadOutreachStats } from "@/lib/outreach-stats";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Outreach stats",
  robots: { index: false, follow: false },
};

export default async function OutreachStatsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const jar = await cookies();
  const authed = Boolean(sessionToken()) && jar.get(SESSION_COOKIE)?.value === sessionToken();
  const ignored = jar.get(IGNORE_COOKIE)?.value === "1";
  const failed = (await searchParams).error === "1";

  if (!authed) {
    return (
      <main className="wrap py-10">
        <h1 className="serif text-4xl tracking-tight">Outreach stats</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
          Enter the outreach API key to view tracked links. The key is stored in a private cookie and is never put in the URL.
        </p>
        {failed ? <p className="mt-4 text-sm text-[#8a2b2b]">That key did not match. Try again.</p> : null}
        <form className="hairline mt-6 max-w-md rounded-3xl bg-paper-2 p-5" method="post" action="/api/outreach-login">
          <label className="block text-sm">
            API key
            <input
              className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3"
              type="password"
              name="key"
              autoComplete="current-password"
              required
            />
          </label>
          <button className="mt-4 rounded-full bg-forest px-5 py-3 text-sm font-medium text-[#f7f4ee]" type="submit">
            Open stats
          </button>
        </form>
      </main>
    );
  }

  const stats = await loadOutreachStats();
  const slugEntries = Object.entries(stats.slugs);

  return (
    <main className="wrap py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="serif text-4xl tracking-tight">Outreach stats</h1>
          <p className="mt-2 text-sm text-muted">{stats.totals.opens} recorded opens</p>
        </div>
        <form method="post" action="/api/outreach-ignore">
          <button className="rounded-full border border-line-strong px-4 py-2 text-sm" type="submit">
            {ignored ? "This browser is ignored" : "Ignore my clicks on this browser"}
          </button>
        </form>
      </div>

      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <Totals title="By channel" values={stats.totals.byChannel} />
        <Totals title="By project" values={stats.totals.byProject} />
      </section>

      <section className="mt-8 grid gap-4">
        {slugEntries.length === 0 ? (
          <p className="text-sm text-muted">No tracked opens yet.</p>
        ) : (
          slugEntries.map(([slug, row]) => (
            <article key={slug} className="hairline rounded-3xl bg-paper-2 p-5">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <h2 className="text-lg font-medium">/go/{slug}</h2>
                <p className="text-sm text-muted">{row.opens} opens · last {formatWhen(row.lastOpen)}</p>
              </div>
              <p className="mt-3 text-sm text-muted">Channels: {formatMap(row.channels)}</p>
              <p className="mt-1 text-sm text-muted">Destinations: {formatMap(row.destinations)}</p>
              <p className="mt-1 text-sm text-muted">
                Engagement: {row.engagement.visits} summaries
                {row.engagement.avgDwellMs ? ` · ~${Math.round(row.engagement.avgDwellMs / 1000)}s avg` : ""}
              </p>
            </article>
          ))
        )}
      </section>
    </main>
  );
}

function Totals({ title, values }: { title: string; values: Record<string, number> }) {
  const entries = Object.entries(values);
  return (
    <section className="hairline rounded-3xl bg-paper-2 p-5">
      <h2 className="text-sm font-medium">{title}</h2>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-muted">None yet</p>
      ) : (
        <ul className="mt-3 space-y-1 text-sm">
          {entries.map(([label, count]) => (
            <li key={label} className="flex justify-between gap-3">
              <span>{label}</span>
              <span className="text-muted">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function formatMap(values: Record<string, number>) {
  const entries = Object.entries(values);
  if (entries.length === 0) return "none";
  return entries.map(([label, count]) => `${label} ${count}`).join(", ");
}

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
