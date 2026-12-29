"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { OutreachEngagement } from "@/components/outreach-engagement";
import { analyze, presets, type AnalyzerResult } from "@/lib/analyzer";
import {
  certifications,
  education,
  experience,
  metrics,
  profile,
  rfxModules,
  showcase,
  type ShowcaseId,
} from "@/lib/profile";

const DEMO_VIEW = "https://drive.google.com/file/d/1yQS6691inPQ0iX3RaPcMyHKyAD2p7DLQ/view?usp=drivesdk";
const DEMO_EMBED = "https://drive.google.com/file/d/1yQS6691inPQ0iX3RaPcMyHKyAD2p7DLQ/preview";

type Mode = "hire" | "sprint";
type PresetId = keyof typeof presets | "manual";

const copy = {
  hire: {
    eyebrow: "Full-time · Founder’s Associate, AI implementation, solutions, forward deployed, presales",
    headline: "Presales judgment, and the software to run the bid.",
    lede: "Faizan Khan spent nearly three years on enterprise RFP, RFI, and RFQ lifecycles at Tech Mahindra, and ships full-stack AI and automation systems himself. The flagship is RFx Workbench.",
    bullets: [
      "Supported end-to-end deal cycles across Sales, Architecture, Solutions, Delivery, Finance, and Legal.",
      "Built RFx Workbench for parsing, shredding, knowledge reuse, drafting, diffing, and export.",
      "MBA in Marketing and Finance, with shipped products in marketplaces, markets, and operations automation.",
    ],
    primary: "Request an interview",
    secondary: "See the proof",
  },
  sprint: {
    eyebrow: "7-day fixed-fee sprint · AI RFP automation, internal ops, rapid prototypes",
    headline: "A working RFP system in seven days.",
    lede: "For founders and agencies who need proposal throughput without a long build. The sprint is scoped from your volume, and the work maps onto RFx Workbench: parse, shred, reuse, draft, diff, export.",
    bullets: [
      "AI RFP and proposal automation, grounded in a workbench already tested on real RFPs.",
      "Custom internal operations workflows, built and handed over inside a fixed week.",
      "Rapid full-stack prototypes when the bottleneck is a product, not a document.",
    ],
    primary: "Book a 7-day sprint",
    secondary: "Run the analyzer",
  },
} as const;

export function Site() {
  const [mode, setMode] = useState<Mode>("hire");
  const [active, setActive] = useState<ShowcaseId>("rfx");
  const item = showcase.find((entry) => entry.id === active) ?? showcase[0];
  const hero = copy[mode];

  function go(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("offer") === "sprint") setMode("sprint");
    const project = params.get("project");
    if (project && showcase.some((entry) => entry.id === project)) {
      setActive(project as ShowcaseId);
    }
    const hash = window.location.hash.replace("#", "");
    if (hash) {
      window.requestAnimationFrame(() => go(hash));
    }
  }, []);

  return (
    <div>
      <OutreachEngagement />
      <a className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-paper-2 focus:px-3 focus:py-2" href="#main">
        Skip to content
      </a>
      <header className="sticky top-0 z-20 border-b border-line bg-[color-mix(in_srgb,var(--paper)_88%,white)] backdrop-blur">
        <div className="wrap flex items-center justify-between gap-4 py-3">
          <a href="#top" className="serif text-lg tracking-tight">
            Faizan Khan
          </a>
          <nav className="hidden items-center gap-5 text-sm text-muted md:flex" aria-label="Primary">
            <a href="#analyzer">Analyzer</a>
            <a href="#work">Work</a>
            <a href="#record">Record</a>
            <a href="#inquire">Inquire</a>
          </nav>
          <ModeToggle mode={mode} onChange={setMode} compact />
        </div>
      </header>

      <main id="main">
        <section id="top" className="wrap grid gap-10 py-10 md:grid-cols-[1.3fr_0.7fr] md:py-14">
          <div>
            <ModeToggle mode={mode} onChange={setMode} />
            <p className="mt-8 text-sm text-muted">{hero.eyebrow}</p>
            <h1 className="serif mt-4 max-w-3xl text-5xl leading-[0.95] tracking-tight md:text-6xl">{hero.headline}</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted">{hero.lede}</p>
            <ul className="mt-6 max-w-2xl space-y-3 text-[15px] leading-7">
              {hero.bullets.map((bullet) => (
                <li key={bullet} className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                className="rounded-full bg-forest px-5 py-3 text-sm font-medium text-[#f7f4ee]"
                onClick={() => go("inquire")}
              >
                {hero.primary}
              </button>
              <button
                type="button"
                className="rounded-full border border-line-strong px-5 py-3 text-sm font-medium"
                onClick={() => go(mode === "hire" ? "work" : "analyzer")}
              >
                {hero.secondary}
              </button>
              <button
                type="button"
                className="rounded-full border border-forest px-5 py-3 text-sm font-medium text-forest"
                onClick={() => go("rfx-demo")}
              >
                Watch 3-Min Demo
              </button>
            </div>
          </div>

          <aside className="hairline self-start rounded-3xl bg-paper-2 p-6">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Current record</p>
            <p className="serif mt-3 text-3xl">Faizan Khan</p>
            <p className="mt-2 text-sm leading-6 text-muted">
              {profile.location}. {profile.availability}.
            </p>
            <dl className="mt-6 space-y-4 text-sm">
              <div>
                <dt className="text-muted">Flagship</dt>
                <dd className="mt-1">RFx Workbench · Python, SQLite, web UI</dd>
              </div>
              <div>
                <dt className="text-muted">Enterprise presales</dt>
                <dd className="mt-1">Tech Mahindra · June 2022 – May 2025</dd>
              </div>
              <div>
                <dt className="text-muted">Education</dt>
                <dd className="mt-1">MBA, Jamia Millia Islamia · 8.72 CGPA</dd>
              </div>
            </dl>
            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              <a className="underline decoration-line-strong underline-offset-4" href={profile.links.linkedin}>
                LinkedIn
              </a>
              <a className="underline decoration-line-strong underline-offset-4" href={profile.links.github}>
                GitHub
              </a>
              <a className="underline decoration-line-strong underline-offset-4" href={profile.links.x}>
                X
              </a>
              <a className="underline decoration-line-strong underline-offset-4" href={`mailto:${profile.email}`}>
                Email
              </a>
            </div>
          </aside>
        </section>

        <section aria-label="Verified metrics" className="border-y border-line bg-paper-2">
          <div className="wrap grid grid-cols-2 gap-px bg-line md:grid-cols-3 lg:grid-cols-6">
            {metrics.map((metric) => (
              <div key={metric.label} className="bg-paper-2 px-4 py-6">
                <p className="serif text-3xl tracking-tight">{metric.value}</p>
                <p className="mt-2 text-xs leading-5 text-muted">{metric.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wrap py-16">
          <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Flagship proof</p>
              <h2 className="serif mt-3 text-4xl tracking-tight">RFx Workbench</h2>
              <p className="mt-4 text-[15px] leading-7 text-muted">
                An end-to-end RFP system Faizan already built: Python, SQLite, and a web UI. Tested on real RFPs. The 3-minute walkthrough is below, and the analyzer scores a bid desk against this pipeline.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="rounded-full bg-forest px-5 py-3 text-sm font-medium text-[#f7f4ee]"
                  onClick={() => go("rfx-demo")}
                >
                  Watch 3-Min Demo
                </button>
                <button
                  type="button"
                  className="text-sm underline decoration-line-strong underline-offset-4"
                  onClick={() => {
                    setActive("rfx");
                    go("work");
                  }}
                >
                  Open the RFx Workbench record
                </button>
              </div>
            </div>
            <ol className="grid gap-3 sm:grid-cols-2">
              {rfxModules.map((module, index) => (
                <li key={module.file} className="hairline rounded-2xl bg-paper-2 p-4">
                  <p className="font-mono text-xs text-muted">
                    {String(index + 1).padStart(2, "0")} · {module.file}
                  </p>
                  <p className="mt-2 font-medium">{module.name}</p>
                  <p className="mt-2 text-sm leading-6 text-muted">{module.detail}</p>
                </li>
              ))}
            </ol>
          </div>

          <figure id="rfx-demo" className="hairline mt-8 rounded-3xl bg-paper-2 p-4 md:p-5">
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#141311]">
              <iframe
                className="absolute inset-0 h-full w-full"
                src={DEMO_EMBED}
                title="RFx Workbench 3-minute walkthrough"
                allow="autoplay"
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            <figcaption className="mt-4 flex flex-col gap-2 text-sm leading-6 text-muted md:flex-row md:items-center md:justify-between">
              <span>RFx Workbench walkthrough · about 3 minutes · parsing, shredding, knowledge base, drafting, diffing, and export.</span>
              <a
                className="shrink-0 text-ink underline decoration-line-strong underline-offset-4"
                href={DEMO_VIEW}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open 3-min walkthrough in Google Drive ↗
              </a>
            </figcaption>
          </figure>
        </section>

        <Analyzer
          onOpenRfx={() => {
            setActive("rfx");
            go("work");
          }}
          onSprint={() => {
            setMode("sprint");
            go("inquire");
          }}
        />

        <section id="work" className="wrap py-16">
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Shipped proof of work</p>
          <h2 className="serif mt-3 max-w-3xl text-4xl tracking-tight md:text-5xl">What has already been built and operated.</h2>
          <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Proof of work">
            {showcase.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={active === entry.id}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm ${
                  active === entry.id ? "border-forest bg-forest text-[#f7f4ee]" : "border-line bg-paper-2"
                }`}
                onClick={() => setActive(entry.id)}
              >
                {entry.flagship ? "RFx Workbench" : entry.name}
              </button>
            ))}
          </div>

          <article className="hairline mt-6 rounded-3xl bg-paper-2 p-6 md:p-8">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">{item.kicker}</p>
            <h3 className="serif mt-3 text-4xl tracking-tight">{item.name}</h3>
            <div className="mt-8 grid gap-8 md:grid-cols-2">
              <div>
                <h4 className="text-sm font-medium">Problem</h4>
                <p className="mt-2 text-[15px] leading-7 text-muted">{item.problem}</p>
                <h4 className="mt-6 text-sm font-medium">Architecture</h4>
                <p className="mt-2 text-[15px] leading-7 text-muted">{item.architecture}</p>
              </div>
              <div>
                <h4 className="text-sm font-medium">Stack</h4>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {item.stack.map((tech) => (
                    <li key={tech} className="rounded-full border border-line px-3 py-1 text-sm">
                      {tech}
                    </li>
                  ))}
                </ul>
                <h4 className="mt-6 text-sm font-medium">Outcomes</h4>
                <ul className="mt-3 space-y-2 text-[15px] leading-7 text-muted">
                  {item.outcomes.map((outcome) => (
                    <li key={outcome}>{outcome}</li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        </section>

        <section id="record" className="border-y border-line bg-paper-2">
          <div className="wrap grid gap-12 py-16 md:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Experience</p>
              <div className="mt-6 space-y-8">
                {experience.map((job) => (
                  <article key={job.org}>
                    <h3 className="text-lg font-medium">{job.org}</h3>
                    <p className="mt-1 text-sm">{job.role}</p>
                    <p className="mt-1 text-sm text-muted">{job.when}</p>
                    <p className="mt-2 text-sm leading-6 text-muted">{job.detail}</p>
                  </article>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Education and certifications</p>
              <div className="mt-6 space-y-8">
                {education.map((entry) => (
                  <article key={entry.school}>
                    <h3 className="text-lg font-medium">{entry.credential}</h3>
                    <p className="mt-1 text-sm">{entry.school}</p>
                    <p className="mt-1 text-sm text-muted">{entry.when}</p>
                    <p className="mt-2 text-sm leading-6 text-muted">{entry.detail}</p>
                  </article>
                ))}
              </div>
              <ul className="mt-8 space-y-2 text-sm">
                {certifications.map((cert) => (
                  <li key={cert} className="border-t border-line pt-2">
                    {cert}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <Inquiry mode={mode} />
      </main>

      <footer className="border-t border-line">
        <div className="wrap flex flex-col gap-3 py-8 text-sm text-muted md:flex-row md:items-center md:justify-between">
          <p>Faizan Khan · India (Remote & Global)</p>
          <p>Figures on this page are limited to the verified record.</p>
        </div>
      </footer>
    </div>
  );
}

function ModeToggle({
  mode,
  onChange,
  compact = false,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
  compact?: boolean;
}) {
  return (
    <div
      className={`inline-flex rounded-full border border-line bg-paper-2 p-1 ${compact ? "text-xs" : "text-sm"}`}
      role="group"
      aria-label="Visitor intent"
    >
      <button
        type="button"
        aria-pressed={mode === "hire"}
        className={`rounded-full px-3 py-2 ${mode === "hire" ? "bg-forest text-[#f7f4ee]" : "text-muted"}`}
        onClick={() => onChange("hire")}
      >
        {compact ? "Hiring" : "Hiring full-time"}
      </button>
      <button
        type="button"
        aria-pressed={mode === "sprint"}
        className={`rounded-full px-3 py-2 ${mode === "sprint" ? "bg-forest text-[#f7f4ee]" : "text-muted"}`}
        onClick={() => onChange("sprint")}
      >
        {compact ? "Sprint" : "Book a 7-day sprint"}
      </button>
    </div>
  );
}

function Analyzer({ onOpenRfx, onSprint }: { onOpenRfx: () => void; onSprint: () => void }) {
  const [preset, setPreset] = useState<PresetId>("agency");
  const [volume, setVolume] = useState("8");
  const [hours, setHours] = useState("28");
  const [team, setTeam] = useState("4");
  const [rate, setRate] = useState("");
  const [snippet, setSnippet] = useState("");

  const result = useMemo(() => {
    const hourly = rate.trim() === "" ? null : Number(rate);
    return analyze({
      monthlyVolume: Number(volume),
      hoursPerProposal: Number(hours),
      teamSize: Number(team),
      hourlyCost: hourly,
      snippet,
    });
  }, [volume, hours, team, rate, snippet]);

  function applyPreset(id: keyof typeof presets) {
    const next = presets[id];
    setPreset(id);
    setVolume(String(next.monthlyVolume));
    setHours(String(next.hoursPerProposal));
    setTeam(String(next.teamSize));
    setSnippet(next.snippet);
  }

  return (
    <section id="analyzer" className="border-y border-line bg-[#efeae1]">
      <div className="wrap py-16">
        <p className="text-xs uppercase tracking-[0.16em] text-muted">Interactive demo · Runs in your browser</p>
        <h2 className="serif mt-3 max-w-3xl text-4xl tracking-tight md:text-5xl">AI RFP and presales automation analyzer</h2>
        <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted">
          Score bid readiness, estimate hours, and get a 7-day blueprint mapped to RFx Workbench. No API key. Paste only text you are willing to analyze on this page.
        </p>

        <div className="mt-8 flex flex-wrap gap-2">
          {(Object.keys(presets) as (keyof typeof presets)[]).map((id) => (
            <button
              key={id}
              type="button"
              className={`rounded-full border px-4 py-2 text-sm ${
                preset === id ? "border-forest bg-forest text-[#f7f4ee]" : "border-line bg-paper-2"
              }`}
              onClick={() => applyPreset(id)}
            >
              {presets[id].label}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <form className="hairline rounded-3xl bg-paper-2 p-5" onSubmit={(event) => event.preventDefault()}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="RFPs per month" value={volume} onChange={(value) => { setPreset("manual"); setVolume(value); }} />
              <Field label="Hours per proposal" value={hours} onChange={(value) => { setPreset("manual"); setHours(value); }} />
              <Field label="People on the bid team" value={team} onChange={(value) => { setPreset("manual"); setTeam(value); }} />
              <Field
                label="Blended hourly cost (optional)"
                value={rate}
                onChange={(value) => { setPreset("manual"); setRate(value); }}
                placeholder="Your figure"
              />
            </div>
            <label className="mt-4 block text-sm">
              RFP excerpt (optional)
              <textarea
                className="mt-2 min-h-44 w-full rounded-2xl border border-line bg-paper px-3 py-3 text-sm leading-6"
                value={snippet}
                maxLength={8000}
                onChange={(event) => {
                  setPreset("manual");
                  setSnippet(event.target.value);
                }}
                placeholder="Paste a non-confidential excerpt, or use Custom RFP text analysis for an illustrative sample."
              />
            </label>
            <p className="mt-3 text-xs leading-5 text-muted">
              Scenario defaults are editable planning inputs, not Faizan’s rates or a client’s measured baseline.
            </p>
          </form>

          <Results result={result} onOpenRfx={onOpenRfx} onSprint={onSprint} />
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block text-sm">
      {label}
      <input
        className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3"
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Results({
  result,
  onOpenRfx,
  onSprint,
}: {
  result: AnalyzerResult | null;
  onOpenRfx: () => void;
  onSprint: () => void;
}) {
  if (!result) {
    return (
      <div className="hairline rounded-3xl bg-paper-2 p-6">
        <p className="text-sm text-muted">Enter a monthly RFP volume, hours per proposal, and team size above zero.</p>
      </div>
    );
  }

  return (
    <div className="hairline rounded-3xl bg-paper-2 p-6">
      <div className="grid grid-cols-2 gap-4">
        <Score label="Bid readiness" value={result.bidReadiness} />
        <Score label="Automation score" value={result.automationScore} />
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-sand px-4 py-3">
          <p className="text-xs text-muted">Hours saved / month</p>
          <p className="serif mt-1 text-3xl">{result.hoursSaved}</p>
          <p className="mt-1 text-xs text-muted">of {result.monthlyHours} bid hours</p>
        </div>
        <div className="rounded-2xl bg-sand px-4 py-3">
          <p className="text-xs text-muted">Cost saved / month</p>
          <p className="serif mt-1 text-3xl">{result.costSaved == null ? "—" : result.costSaved.toLocaleString()}</p>
          <p className="mt-1 text-xs text-muted">
            {result.costSaved == null ? "Add your hourly cost" : "In the currency of your hourly cost"}
          </p>
        </div>
      </div>

      {result.detectedSections.length > 0 || result.missingSections.length > 0 ? (
        <div className="mt-5 text-sm leading-6">
          <p>
            <span className="font-medium">Sections found. </span>
            {result.detectedSections.join(", ") || "None"}
          </p>
          <p className="mt-1 text-muted">
            <span className="font-medium text-ink">Not clearly present. </span>
            {result.missingSections.join(", ") || "None"}
          </p>
        </div>
      ) : null}

      <h3 className="mt-6 text-sm font-medium">Top workflow bottlenecks</h3>
      <ul className="mt-3 space-y-3">
        {result.bottlenecks.map((bottleneck) => (
          <li key={bottleneck.title} className="border-t border-line pt-3">
            <p className="text-sm font-medium">{bottleneck.title}</p>
            <p className="mt-1 text-sm leading-6 text-muted">{bottleneck.detail}</p>
            <p className="mt-1 font-mono text-xs text-forest">{bottleneck.module}</p>
          </li>
        ))}
      </ul>

      <h3 className="mt-6 text-sm font-medium">Custom 7-day RFx Workbench blueprint</h3>
      <ol className="mt-3 space-y-3">
        {result.blueprint.map((day) => (
          <li key={day.day} className="grid grid-cols-[4.5rem_1fr] gap-3 text-sm">
            <span className="text-muted">{day.day}</span>
            <span>
              <span className="font-medium">{day.title}</span>
              <span className="mt-1 block leading-6 text-muted">{day.detail}</span>
              <span className="mt-1 block font-mono text-xs text-forest">{day.module}</span>
            </span>
          </li>
        ))}
      </ol>

      <details className="mt-5 text-sm text-muted">
        <summary className="cursor-pointer text-ink">How this is calculated</summary>
        <ul className="mt-2 space-y-2 leading-6">
          {result.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </details>

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="rounded-full bg-forest px-4 py-2 text-sm text-[#f7f4ee]" onClick={onSprint}>
          Scope this as a sprint
        </button>
        <button type="button" className="rounded-full border border-line-strong px-4 py-2 text-sm" onClick={onOpenRfx}>
          See RFx Workbench
        </button>
      </div>
    </div>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs text-muted">{label}</p>
        <p className="serif text-3xl">{value}</p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand">
        <div className="h-full bg-forest" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function Inquiry({ mode }: { mode: Mode }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");
  const defaultType = mode === "sprint" ? "7-Day Sprint" : "Full-Time Role";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("sending");
    setMessage("");
    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          company: data.get("company"),
          inquiryType: data.get("inquiryType"),
          message: data.get("message"),
          website: data.get("website"),
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; id?: string; error?: string };
      if (!response.ok || !payload.ok) {
        setStatus("error");
        setMessage(payload.error ?? "The inquiry could not be saved.");
        return;
      }
      setStatus("sent");
      setReference(payload.id ?? "");
      form.reset();
    } catch {
      setStatus("error");
      setMessage("The inquiry could not be saved. Email directly instead.");
    }
  }

  return (
    <section id="inquire" className="wrap grid gap-10 py-16 md:grid-cols-[0.8fr_1.2fr]">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">Inquiry</p>
        <h2 className="serif mt-3 text-4xl tracking-tight">Interview, sprint, or a direct note.</h2>
        <p className="mt-4 text-[15px] leading-7 text-muted">
          Submissions are stored for Faizan to review. You can also write directly.
        </p>
        <div className="mt-6 space-y-2 text-sm">
          <p>
            <a className="underline decoration-line-strong underline-offset-4" href={`mailto:${profile.email}`}>
              {profile.email}
            </a>
          </p>
          <p>
            <a className="underline decoration-line-strong underline-offset-4" href={profile.links.linkedin}>
              LinkedIn
            </a>
          </p>
          <p>
            <a className="underline decoration-line-strong underline-offset-4" href={profile.links.github}>
              GitHub
            </a>
          </p>
          <p>
            <a className="underline decoration-line-strong underline-offset-4" href={profile.links.x}>
              X
            </a>
          </p>
        </div>
      </div>

      <form className="hairline rounded-3xl bg-paper-2 p-6" onSubmit={onSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            Name
            <input required name="name" className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3" />
          </label>
          <label className="block text-sm">
            Email
            <input required type="email" name="email" className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3" />
          </label>
          <label className="block text-sm">
            Company
            <input required name="company" className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3" />
          </label>
          <label className="block text-sm">
            Inquiry type
            <select
              key={defaultType}
              name="inquiryType"
              defaultValue={defaultType}
              className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-3"
            >
              <option>Full-Time Role</option>
              <option>7-Day Sprint</option>
              <option>Consulting</option>
            </select>
          </label>
        </div>
        <label className="mt-4 block text-sm">
          Message
          <textarea
            required
            name="message"
            minLength={20}
            className="mt-2 min-h-36 w-full rounded-2xl border border-line bg-paper px-3 py-3"
            placeholder="Role, sprint scope, or the RFP workflow you want to change."
          />
        </label>
        <div className="hidden" aria-hidden="true">
          <label>
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <button
          type="submit"
          disabled={status === "sending"}
          className="mt-5 rounded-full bg-forest px-5 py-3 text-sm font-medium text-[#f7f4ee] disabled:opacity-60"
        >
          {status === "sending" ? "Sending…" : "Send inquiry"}
        </button>
        {status === "sent" ? (
          <p className="mt-4 text-sm leading-6" role="status">
            Inquiry saved{reference ? ` · reference ${reference}` : ""}. Faizan can also be reached at {profile.email}.
          </p>
        ) : null}
        {status === "error" ? (
          <p className="mt-4 text-sm leading-6" role="alert">
            {message}
          </p>
        ) : null}
      </form>
    </section>
  );
}
