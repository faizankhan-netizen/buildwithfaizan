export const profile = {
  name: "Faizan Khan",
  location: "India (Remote & Global)",
  availability: "Available for remote and global work",
  email: "faizankhan.contact@gmail.com",
  links: {
    linkedin: "https://www.linkedin.com/in/faizan-khan2000/",
    github: "https://github.com/BuildWithFaizan",
    x: "https://x.com/BuildWithFaizan",
  },
} as const;

export const metrics = [
  { value: "~$2M", label: "ARR contract renewals supported" },
  { value: "~$500K", label: "Incremental upsell / cross-sell" },
  { value: "+25%", label: "Growth in overall contract value" },
  { value: "−10%", label: "Proposal turnaround time" },
  { value: "5", label: "Shipped software builds" },
  { value: "8.72", label: "MBA CGPA, Jamia Millia Islamia" },
] as const;

export const rfxModules = [
  {
    file: "parsers.py",
    name: "RFP parsing",
    detail: "Reads an incoming RFP and separates structure, sections, and response obligations.",
  },
  {
    file: "shredder.py",
    name: "Requirement shredding",
    detail: "Breaks the parsed RFP into discrete requirements a bid team can assign and answer.",
  },
  {
    file: "knowledge.py",
    name: "Proposal knowledge base",
    detail: "Keeps reusable proposal language so repeat questions are not rewritten from scratch.",
  },
  {
    file: "drafter.py",
    name: "Response drafting",
    detail: "Drafts answers against shredded requirements and the knowledge base.",
  },
  {
    file: "diff.py",
    name: "Version diffing",
    detail: "Shows what changed between proposal versions during review.",
  },
  {
    file: "exporters.py",
    name: "Proposal export",
    detail: "Exports the finished proposal from the workbench.",
  },
] as const;

export type ShowcaseId =
  | "rfx"
  | "neev"
  | "conviction"
  | "budget"
  | "learn"
  | "techm"
  | "biryani";

export type ShowcaseItem = {
  id: ShowcaseId;
  name: string;
  kicker: string;
  flagship?: boolean;
  problem: string;
  architecture: string;
  stack: string[];
  outcomes: string[];
};

export const showcase: ShowcaseItem[] = [
  {
    id: "rfx",
    name: "RFx Workbench",
    kicker: "Flagship · End-to-end RFP processing",
    flagship: true,
    problem:
      "Enterprise RFP work stalls in the same places: the document has to be read, requirements have to be pulled apart, prior answers have to be found, drafts have to be written, reviewers have to see what changed, and the pack has to be exported. RFx Workbench is the system Faizan built for that full path.",
    architecture:
      "A Python and SQLite application with a web UI. The pipeline runs parsers.py for RFP parsing, shredder.py for requirement shredding, knowledge.py for the reusable proposal knowledge base, drafter.py for automated response drafting, diff.py for version diffing, and exporters.py for proposal export.",
    stack: ["Python", "SQLite", "Web UI"],
    outcomes: [
      "Covers end-to-end RFP processing in one workbench, from parse through export.",
      "Tested on real RFPs, with recorded product demos.",
      "The modules map directly to the bottlenecks scored in the analyzer on this page.",
    ],
  },
  {
    id: "neev",
    name: "Neev (ProjectLink)",
    kicker: "Solo build · B2B marketplace",
    problem:
      "Construction buyers need a landed cost, not a shelf price. Bulk rates, freight by location, and heavy-equipment rental sit in separate workflows.",
    architecture:
      "A multi-sided B2B construction materials marketplace with a Dynamic True Landed Cost engine (bulk rates plus location-based freight) and a peer-to-peer heavy equipment rental workflow.",
    stack: ["Next.js 15", "React", "Node.js", "Tailwind CSS"],
    outcomes: [
      "Shipped as a solo full-stack build.",
      "Landed cost combines bulk rates with location-based freight.",
      "Includes a P2P heavy equipment rental workflow.",
    ],
  },
  {
    id: "conviction",
    name: "Conviction-III",
    kicker: "Solo build · Equities scanner",
    problem:
      "Indian equities screening that also has to respect AAOIFI Shariah constraints needs more than a price chart. Delivery-volume spikes and promoter acquisition filings are separate sources.",
    architecture:
      "An algorithmic equities momentum and anomaly scanner. It parses NSE Bhavcopy for 2x+ delivery volume spikes and tracks SEBI SAST promoter acquisitions, with strict AAOIFI Shariah compliance.",
    stack: ["Node.js", "Zerodha Kite API", "Telegram Bot API"],
    outcomes: [
      "Shipped as a solo build.",
      "Flags 2x+ delivery volume spikes from NSE Bhavcopy.",
      "Tracks SEBI SAST promoter acquisitions under AAOIFI Shariah rules.",
    ],
  },
  {
    id: "budget",
    name: "Budget Guardian",
    kicker: "Solo build · Ordering automation",
    problem:
      "Food-delivery checkout makes it easy to exceed a budget. Coupon combinations change the landed cost, and the check has to happen at cart intent.",
    architecture:
      "Cost-aware ordering automation that intercepts cart intent, checks budget allowances, and optimizes digital coupon combinations for the lowest landed cost.",
    stack: ["Node.js", "Python", "MCP"],
    outcomes: [
      "Shipped as a solo build.",
      "Checks budget allowances when cart intent appears.",
      "Optimizes coupon combinations for lowest landed cost.",
    ],
  },
  {
    id: "learn",
    name: "Learn-in-Public Agent",
    kicker: "Solo build · Research agent",
    problem:
      "Keeping up with technical discussion across Hacker News and Reddit is manual, and the useful output is an analytical thread, not a raw crawl.",
    architecture:
      "A lightweight autonomous research and trend-curation agent, under 150 lines of pure JavaScript, that crawls Hacker News and Reddit and drafts analytical threads.",
    stack: ["Node.js", "Puppeteer", "AI models"],
    outcomes: [
      "Shipped as a solo build.",
      "Under 150 lines of pure JavaScript.",
      "Crawls Hacker News and Reddit and drafts analytical threads.",
    ],
  },
  {
    id: "techm",
    name: "Tech Mahindra Presales",
    kicker: "June 2022 – May 2025 · Noida / Hyderabad",
    problem:
      "RFP, RFI, and RFQ deals move across Sales, Technical Architecture, Solutions, Delivery, Finance, and Legal. Slow assembly and unstructured pricing show up in turnaround and contract value.",
    architecture:
      "Presales Professional (Business Associate). Supported end-to-end RFP/RFI/RFQ deal lifecycles, including pricing models, deal structuring, and standardized proposal templates.",
    stack: ["RFP / RFI / RFQ", "Deal structuring", "Proposal templates"],
    outcomes: [
      "Supported ~$2M ARR contract renewals.",
      "Supported ~$500K incremental upsell and cross-sell revenue.",
      "~25% growth in overall contract value via pricing models and deal structuring.",
      "10% faster proposal turnaround via standardized templates.",
      "Certified tenure: 2 years 11 months.",
    ],
  },
  {
    id: "biryani",
    name: "Biryani On Cloud",
    kicker: "June 2025 – March 2026",
    problem:
      "A cloud-kitchen operation needs written SOPs, procurement, pricing, and marketplace execution before revenue is repeatable.",
    architecture:
      "Co-founder and Operations Lead. Built end-to-end SOPs, procurement, pricing, and Zomato/Swiggy marketplace growth.",
    stack: ["SOPs", "Procurement", "Pricing", "Zomato", "Swiggy"],
    outcomes: [
      "10-month operating tenure.",
      "Sustained ~₹40,000 monthly revenue.",
    ],
  },
];

export const experience = [
  {
    org: "Tech Mahindra Limited",
    role: "Presales Professional (Business Associate)",
    when: "June 2022 – May 2025 · 2 yrs 11 mos · Noida / Hyderabad",
    detail:
      "Supported end-to-end RFP/RFI/RFQ deal lifecycles across Sales, Technical Architecture, Solutions, Delivery, Finance, and Legal.",
  },
  {
    org: "Biryani On Cloud",
    role: "Co-founder & Operations Lead",
    when: "June 2025 – March 2026 · 10 months",
    detail:
      "Built end-to-end SOPs, procurement, pricing, and Zomato/Swiggy marketplace growth sustaining ~₹40,000 monthly revenue.",
  },
  {
    org: "The NEXUS Initiative",
    role: "Co-Founder & Operations Lead",
    when: "AI-native education",
    detail:
      "AI-native education platforms and digital literacy frameworks for resource-constrained schools.",
  },
] as const;

export const education = [
  {
    school: "Jamia Millia Islamia, New Delhi",
    credential: "MBA (Marketing & Finance)",
    when: "2020–2022",
    detail:
      "8.72 CGPA, First Division with Distinction. Content Head, Finance Club (70% engagement growth).",
  },
  {
    school: "Aligarh Muslim University",
    credential: "B.Com (Hons.)",
    when: "2017–2020",
    detail: "7.214 CGPA, First Division.",
  },
] as const;

export const certifications = [
  "Microsoft Azure Fundamentals (AZ-900)",
  "Google IT Automation with Python",
  "Google Data Analytics",
  "Duke Excel to MySQL",
  "Google AI Fundamentals (2026)",
] as const;
