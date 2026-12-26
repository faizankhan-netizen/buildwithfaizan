export type AnalyzerInput = {
  monthlyVolume: number;
  hoursPerProposal: number;
  teamSize: number;
  hourlyCost: number | null;
  snippet: string;
};

export type Bottleneck = {
  title: string;
  detail: string;
  module: string;
};

export type BlueprintDay = {
  day: string;
  title: string;
  detail: string;
  module: string;
};

export type AnalyzerResult = {
  bidReadiness: number;
  automationScore: number;
  monthlyHours: number;
  hoursSaved: number;
  costSaved: number | null;
  automationShare: number;
  bottlenecks: Bottleneck[];
  blueprint: BlueprintDay[];
  detectedSections: string[];
  missingSections: string[];
  modules: string[];
  notes: string[];
};

const SECTIONS: { id: string; label: string; patterns: RegExp[] }[] = [
  {
    id: "scope",
    label: "Scope and requirements",
    patterns: [/scope of work/i, /requirement/i, /deliverable/i, /statement of work/i],
  },
  {
    id: "security",
    label: "Security and compliance",
    patterns: [/security/i, /soc\s*2/i, /iso\s*27001/i, /gdpr/i, /compliance/i, /data residency/i],
  },
  {
    id: "architecture",
    label: "Technical architecture",
    patterns: [/architecture/i, /integration/i, /\bapi\b/i, /infrastructure/i, /hosting/i],
  },
  {
    id: "sla",
    label: "SLA and support",
    patterns: [/\bsla\b/i, /support model/i, /uptime/i, /response time/i, /service level/i],
  },
  {
    id: "pricing",
    label: "Commercials and pricing",
    patterns: [/pricing/i, /commercial/i, /rate card/i, /payment terms/i, /cost proposal/i, /\bprice\b/i],
  },
  {
    id: "timeline",
    label: "Implementation timeline",
    patterns: [/timeline/i, /implementation plan/i, /milestone/i, /go-live/i, /schedule/i],
  },
  {
    id: "references",
    label: "References and case studies",
    patterns: [/reference/i, /case stud/i, /past performance/i, /client experience/i],
  },
  {
    id: "legal",
    label: "Legal and contractual terms",
    patterns: [/indemnif/i, /liability/i, /contract/i, /terms and conditions/i, /\bnda\b/i],
  },
];

export const SAMPLE_RFP = `Illustrative sample for analysis. Not a client document.

Request for Proposal: Regional managed IT and implementation services.

1. Scope of work. The bidder shall describe the delivery approach, staffing model, and in-scope services for a 24-month term.

2. Technical requirements. Describe the solution architecture, integrations with existing identity and ticketing systems, and hosting locations.

3. Security and compliance. Provide the current security posture, data residency commitments, and incident response times. State whether an ISO 27001 or SOC 2 report is available.

4. Service levels. State uptime, severity response times, and the support model.

5. Implementation timeline. Provide milestones from kickoff through go-live.

6. Commercials. Submit pricing, payment terms, and any assumptions behind the rate card.

7. Past performance. Include two references for comparable deployments.

Response deadline and submission format will be confirmed in the covering note.`;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

export function analyze(input: AnalyzerInput): AnalyzerResult | null {
  const volume = input.monthlyVolume;
  const hours = input.hoursPerProposal;
  const team = input.teamSize;
  if (![volume, hours, team].every((n) => Number.isFinite(n) && n > 0)) return null;
  if (volume > 200 || hours > 400 || team > 200) return null;

  const snippet = input.snippet.trim().slice(0, 8000);
  const hasSnippet = snippet.length >= 80;
  const detected = hasSnippet
    ? SECTIONS.filter((section) => section.patterns.some((pattern) => pattern.test(snippet)))
    : [];
  const missing = hasSnippet ? SECTIONS.filter((section) => !detected.includes(section)) : [];

  const monthlyHours = volume * hours;
  const loadPerPerson = monthlyHours / team;
  const complexity = hasSnippet ? detected.length / SECTIONS.length : 0.45;

  let bidReadiness: number;
  if (hasSnippet) {
    const coverage = detected.length / SECTIONS.length;
    const lengthFactor = clamp(snippet.length / 1200, 0.35, 1);
    bidReadiness = Math.round(clamp(coverage * 78 + lengthFactor * 22, 8, 96));
  } else {
    const strain = clamp(loadPerPerson / 40, 0, 1);
    const cycle = clamp(hours / 40, 0, 1);
    bidReadiness = Math.round(clamp(78 - strain * 28 - cycle * 16, 18, 82));
  }

  const volumePressure = clamp(volume / 8, 0, 1.4);
  const hourPressure = clamp(hours / 30, 0, 1.3);
  const teamPressure = clamp(loadPerPerson / 36, 0, 1.2);
  const automationScore = Math.round(
    clamp(28 + volumePressure * 22 + hourPressure * 18 + teamPressure * 16 + complexity * 18, 12, 96),
  );

  // Planning estimate only. Share rises with automation score and stays inside 18–40%.
  const automationShare = clamp(0.18 + (automationScore / 100) * 0.22, 0.18, 0.4);
  const hoursSaved = round1(monthlyHours * automationShare);
  const hourlyCost =
    input.hourlyCost != null && Number.isFinite(input.hourlyCost) && input.hourlyCost > 0
      ? input.hourlyCost
      : null;
  const costSaved = hourlyCost == null ? null : Math.round(hoursSaved * hourlyCost);

  const bottlenecks: Bottleneck[] = [];

  if (!hasSnippet || missing.some((section) => section.id === "scope") || hours >= 20) {
    bottlenecks.push({
      title: "Requirements are still extracted by hand",
      detail:
        "Long proposals usually start with someone reading the RFP and rewriting obligations into a tracker. That step is parsing and shredding, before any narrative is written.",
      module: "parsers.py · shredder.py",
    });
  }
  if (volume >= 4 || !hasSnippet || missing.some((section) => section.id === "references" || section.id === "security")) {
    bottlenecks.push({
      title: "Repeat answers are rebuilt each bid",
      detail:
        "Security, delivery, and past-performance answers recur. Without a knowledge base, each RFP reopens the same drafting work.",
      module: "knowledge.py",
    });
  }
  if (hours >= 16 || automationScore >= 55) {
    bottlenecks.push({
      title: "First-draft cycle consumes the calendar",
      detail: `${round1(hours)} hours per proposal across ${round1(volume)} RFPs a month is ${round1(monthlyHours)} hours of bid work before review.`,
      module: "drafter.py",
    });
  }
  if (team >= 3 || loadPerPerson >= 24) {
    bottlenecks.push({
      title: "Review has no clean version trail",
      detail:
        "Once Sales, Solutions, Delivery, Finance, and Legal touch the same pack, reviewers need to see what changed between versions.",
      module: "diff.py",
    });
  }
  if (!hasSnippet || missing.some((section) => section.id === "pricing") || volume >= 6) {
    bottlenecks.push({
      title: "The submission pack is assembled late",
      detail:
        "Commercials, compliance matrices, and the final export often land in the last stretch, after the technical draft is already late.",
      module: "exporters.py",
    });
  }

  const ranked = bottlenecks.slice(0, 3);
  const modules = [...new Set(ranked.flatMap((item) => item.module.split(" · ")))];

  const blueprint: BlueprintDay[] = [
    {
      day: "Day 1",
      title: "Parse the live RFP set",
      detail:
        "Load the current RFP intake into RFx Workbench and run parsers.py so each document has a stable section structure.",
      module: "parsers.py",
    },
    {
      day: "Day 2",
      title: "Shred requirements into a response matrix",
      detail:
        "Run shredder.py and turn obligations into assignable requirements, including any sections this analysis marked thin or missing.",
      module: "shredder.py",
    },
    {
      day: "Day 3",
      title: "Stand up the proposal knowledge base",
      detail:
        "Move repeatable answers — security, delivery, past performance — into knowledge.py so the next bid starts from approved language.",
      module: "knowledge.py",
    },
    {
      day: "Day 4",
      title: "Draft against shredded requirements",
      detail:
        "Use drafter.py to produce a first response tied to the matrix, with a human owner on every requirement.",
      module: "drafter.py",
    },
    {
      day: "Day 5",
      title: "Diff the review cycle",
      detail:
        "Route the draft through reviewers and use diff.py to show what changed between versions before language is locked.",
      module: "diff.py",
    },
    {
      day: "Day 6",
      title: "Export the proposal pack",
      detail:
        "Use exporters.py to produce the submission pack, including commercials and the compliance trail the RFP asked for.",
      module: "exporters.py",
    },
    {
      day: "Day 7",
      title: "Run one real bid and record the cycle",
      detail: `Put one live or recent RFP through the workbench and compare hours against the current ${round1(hours)}-hour baseline. The analyzer’s hour figure is a planning estimate, not a measured result.`,
      module: "RFx Workbench",
    },
  ];

  const notes = [
    "Scores and savings are computed in the browser from the inputs on this page. No external model or paid API is called.",
    "Hours saved apply an 18–40% planning share based on volume, hours, team load, and RFP complexity. They are an estimate for scoping a sprint, not a guarantee.",
    "Faizan’s verified Tech Mahindra result is separate: 10% faster proposal turnaround via standardized templates.",
    "The 7-day blueprint maps those bottlenecks onto RFx Workbench modules: parsers.py, shredder.py, knowledge.py, drafter.py, diff.py, and exporters.py.",
  ];
  if (!hasSnippet) {
    notes.unshift(
      "No RFP text was analyzed. Bid readiness is inferred from volume, hours, and team size. Paste an excerpt for a section-level read.",
    );
  }

  return {
    bidReadiness,
    automationScore,
    monthlyHours: round1(monthlyHours),
    hoursSaved,
    costSaved,
    automationShare,
    bottlenecks: ranked,
    blueprint,
    detectedSections: detected.map((section) => section.label),
    missingSections: missing.map((section) => section.label),
    modules,
    notes,
  };
}

export const presets = {
  agency: {
    id: "agency",
    label: "IT services agency · 8 RFPs/mo",
    monthlyVolume: 8,
    hoursPerProposal: 28,
    teamSize: 4,
    snippet: "",
  },
  saas: {
    id: "saas",
    label: "B2B SaaS team · enterprise deals",
    monthlyVolume: 4,
    hoursPerProposal: 36,
    teamSize: 3,
    snippet: "",
  },
  custom: {
    id: "custom",
    label: "Custom RFP text analysis",
    monthlyVolume: 6,
    hoursPerProposal: 24,
    teamSize: 3,
    snippet: SAMPLE_RFP,
  },
} as const;
