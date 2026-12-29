export const PROJECT_DESTINATIONS = {
  rfx: { kind: "internal", path: "/?project=rfx#work", label: "RFx Workbench" },
  "rfx-workbench": { kind: "internal", path: "/?project=rfx#work", label: "RFx Workbench" },
  neev: { kind: "internal", path: "/?project=neev#work", label: "Neev" },
  projectlink: { kind: "internal", path: "/?project=neev#work", label: "Neev" },
  conviction: { kind: "internal", path: "/?project=conviction#work", label: "Conviction-III" },
  budget: { kind: "internal", path: "/?project=budget#work", label: "Budget Guardian" },
  learn: { kind: "internal", path: "/?project=learn#work", label: "Learn-in-Public Agent" },
  analyzer: { kind: "internal", path: "/#analyzer", label: "Analyzer" },
  work: { kind: "internal", path: "/#work", label: "Work" },
  record: { kind: "internal", path: "/#record", label: "Record" },
  inquire: { kind: "internal", path: "/#inquire", label: "Inquire" },
  github: { kind: "external", url: "https://github.com/BuildWithFaizan", label: "GitHub" },
  linkedin: { kind: "external", url: "https://www.linkedin.com/in/faizan-khan2000/", label: "LinkedIn" },
  x: { kind: "external", url: "https://x.com/BuildWithFaizan", label: "X" },
  bidplume: { kind: "external", url: "https://bidplume.vercel.app", label: "Bidplume" },
} as const;

export const CHANNELS = ["email", "linkedin", "resume", "whatsapp", "x", "twitter", "referral", "other"] as const;

export const FREELANCE_KEYS = new Set(["freelance", "sprint", "contract"]);
export const ACADEMIC_KEYS = new Set(["academic", "phd", "supervisor"]);

export type ProjectKey = keyof typeof PROJECT_DESTINATIONS;
export type Channel = (typeof CHANNELS)[number];

export function isProjectKey(value: string): value is ProjectKey {
  return Object.prototype.hasOwnProperty.call(PROJECT_DESTINATIONS, value);
}

export function isChannel(value: string): value is Channel {
  return (CHANNELS as readonly string[]).includes(value);
}

export function normalizeChannel(value: string | null | undefined): Channel | null {
  const channel = (value ?? "").trim().toLowerCase();
  if (!channel) return null;
  if (channel === "twitter") return "x";
  return isChannel(channel) ? channel : null;
}

export function looseCompanyKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/https?:\/\//g, "")
    .replace(/[^a-z0-9]+/g, "");
}

export function companyMatchesSlug(company: string, slug: string): boolean {
  const companyKey = looseCompanyKey(company);
  const slugKey = looseCompanyKey(slug);
  if (!companyKey || !slugKey) return false;
  if (companyKey === slugKey) return true;
  return slugKey.length >= 3 && companyKey.startsWith(slugKey);
}
