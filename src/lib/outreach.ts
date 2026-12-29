import { createHmac, randomUUID } from "node:crypto";
import { homepageUrl } from "./outreach-host";
import {
  ACADEMIC_KEYS,
  FREELANCE_KEYS,
  PROJECT_DESTINATIONS,
  isProjectKey,
  normalizeChannel,
  type Channel,
} from "./outreach-destinations";

export { GO_HOST, HOME_URL, homepageUrl, isGoHost, rewriteGoPath } from "./outreach-host";
export {
  CHANNELS,
  PROJECT_DESTINATIONS,
  companyMatchesSlug,
  looseCompanyKey,
  normalizeChannel,
} from "./outreach-destinations";

export const DEFAULT_TELEGRAM_CHAT_ID = "717556367";
export const DEDUPE_WINDOW_MS = 5 * 60 * 1000;
export const ALERT_WINDOW_MS = 10 * 60 * 1000;
export const GLOBAL_ALERT_LIMIT = 20;
export const SLUG_ALERT_LIMIT = 8;
export const HOT_OPEN_THRESHOLD = 3;
export const SPREAD_WINDOW_DAYS = 3;
export const SPREAD_VISITOR_THRESHOLD = 2;
export const BEST_TIME_MIN_SAMPLE = 12;
export const DEAD_LINK_DAYS = 4;
export const VISIT_COOKIE = "outreach_visit";
export const IGNORE_COOKIE = "outreach_ignore";
export const SESSION_COOKIE = "outreach_session";
export const ENGAGEMENT_SECTIONS = ["top", "analyzer", "rfx-demo", "work", "record", "inquire"] as const;
export const ENGAGEMENT_CLICKS = ["github", "linkedin", "x", "email", "demo", "rfx", "neev", "bidplume"] as const;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 48;

const BOT_UA =
  /bot|crawler|spider|crawling|preview|slurp|facebookexternalhit|facebot|linkedinbot|slackbot|twitterbot|telegrambot|discordbot|embedly|quora link preview|pinterest|redditbot|applebot|google-inspectiontool|googleother|bingpreview|yandex|baiduspider|duckduckbot|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|anthropic|ccbot|ia_archiver|archive\.org_bot|skypeuripreview|vkshare|outbrain|yahoo! slurp|mediapartners-google|adsbot|apis-google|feedfetcher|google-read-aloud|google-structured-data|storebot|chrome-lighthouse|pingdom|uptimerobot|statuscake|headlesschrome|phantomjs|prerender|vercel-screenshot|vercelbot|python-requests|go-http-client|curl\/|wget\/|httpie|libwww|scrapy|http_request|java\/|okhttp|axios\/|node-fetch|undici|postman|insomnia|^whatsapp\//i;

export type OutreachVariant = "portfolio" | "resume" | "freelance" | "academic" | "project";

export type ParsedOutreachPath = {
  slug: string;
  variant: OutreachVariant;
  project?: string;
  channel?: Channel;
};

export type GeoHint = {
  city: string;
  country: string;
};

export function normalizeSlug(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidSlug(value: string): boolean {
  const slug = normalizeSlug(value);
  return slug.length >= 1 && slug.length <= MAX_SLUG_LENGTH && SLUG_PATTERN.test(slug);
}

export function parseOutreachPath(
  parts: string[] | undefined,
  via?: string | null,
): ParsedOutreachPath | null {
  if (!parts || parts.length === 0 || parts.length > 3) return null;
  const slug = normalizeSlug(parts[0] ?? "");
  if (!isValidSlug(slug)) return null;

  const queryChannel = normalizeChannel(via);
  if (parts.length === 1) {
    return withChannel({ slug, variant: "portfolio" }, queryChannel);
  }

  const second = normalizeSlug(parts[1] ?? "");
  if (parts.length === 3) {
    if (second !== "via") return null;
    const pathChannel = normalizeChannel(parts[2] ?? "");
    if (!pathChannel) return null;
    return { slug, variant: "portfolio", channel: queryChannel ?? pathChannel };
  }

  if (second === "resume") return withChannel({ slug, variant: "resume" }, queryChannel);
  if (FREELANCE_KEYS.has(second)) return withChannel({ slug, variant: "freelance" }, queryChannel);
  if (ACADEMIC_KEYS.has(second)) return withChannel({ slug, variant: "academic" }, queryChannel);
  if (isProjectKey(second)) {
    return withChannel({ slug, variant: "project", project: second }, queryChannel);
  }
  return null;
}

export function resumeDestination(homepage: string, resumeUrl = process.env.RESUME_URL): string {
  const candidate = resumeUrl?.trim() ?? "";
  if (!candidate) return homepage;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.toString();
  } catch {
    return homepage;
  }
  return homepage;
}

export function destinationFor(
  variant: OutreachVariant,
  requestUrl: string,
  hostHeader: string | null,
  project?: string,
): string {
  const home = homepageUrl(requestUrl, hostHeader);
  if (variant === "resume") return resumeDestination(home);
  if (variant === "freelance") return new URL("/?offer=sprint#inquire", home).toString();
  if (variant === "academic") return new URL("/#record", home).toString();
  if (variant === "project" && project && isProjectKey(project)) {
    const dest = PROJECT_DESTINATIONS[project];
    if (dest.kind === "external") return dest.url;
    return new URL(dest.path, home).toString();
  }
  return home;
}

export function landsOnPortfolio(destination: string, requestUrl: string, hostHeader: string | null): boolean {
  try {
    const dest = new URL(destination, homepageUrl(requestUrl, hostHeader));
    const home = new URL(homepageUrl(requestUrl, hostHeader));
    return dest.origin === home.origin;
  } catch {
    return false;
  }
}

export function isPrefetch(headers: Headers): boolean {
  const values = [
    headers.get("purpose"),
    headers.get("sec-purpose"),
    headers.get("x-purpose"),
    headers.get("x-moz"),
    headers.get("next-router-prefetch"),
    headers.get("x-middleware-prefetch"),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return (
    values.includes("prefetch") ||
    values.includes("preview") ||
    values.includes("prerender") ||
    headers.get("next-router-prefetch") === "1"
  );
}

export function isBotUserAgent(userAgent: string | null): boolean {
  const ua = userAgent?.trim() ?? "";
  if (!ua) return true;
  return BOT_UA.test(ua);
}

export function shouldIgnoreOpen(request: Request): boolean {
  if (request.method !== "GET") return true;
  if (isPrefetch(request.headers)) return true;
  if (isBotUserAgent(request.headers.get("user-agent"))) return true;
  return false;
}

export function deviceType(userAgent: string | null): string {
  const ua = userAgent ?? "";
  if (/ipad|tablet|kindle|silk|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android.*mobile|windows phone/i.test(ua)) return "mobile";
  if (ua.trim()) return "desktop";
  return "unknown";
}

export function readGeo(headers: Headers): GeoHint {
  const city = decodeHeader(headers.get("x-vercel-ip-city"));
  const country = decodeHeader(headers.get("x-vercel-ip-country")).toUpperCase();
  return {
    city: sanitizePlace(city),
    country: sanitizePlace(country).slice(0, 8),
  };
}

export function formatLocation(geo: GeoHint): string {
  if (geo.city && geo.country) return `${geo.city}, ${geo.country}`;
  if (geo.city) return geo.city;
  if (geo.country) return geo.country;
  return "Unknown location";
}

export function formatIst(date = new Date()): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function visitorHash(ip: string, userAgent: string, salt: string): string {
  return createHmac("sha256", salt).update(`${ip}|${userAgent}`).digest("hex");
}

export function hashSalt(): string {
  return (
    process.env.OUTREACH_HASH_SALT?.trim() ||
    process.env.TELEGRAM_BOT_TOKEN?.trim() ||
    "buildwithfaizan-outreach"
  );
}

export function clientIp(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length < 80) return realIp;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded && forwarded.length < 80) return forwarded;
  return "local";
}

export function telegramChatId(): string {
  return process.env.TELEGRAM_CHAT_ID?.trim() || DEFAULT_TELEGRAM_CHAT_ID;
}

export function telegramBotToken(): string {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() || process.env.TELEGRAM_TOKEN?.trim() || "";
}

export function notionToken(): string {
  return process.env.NOTION_TOKEN?.trim() || process.env.NOTION_API_KEY?.trim() || "";
}

export function newVisitId(): string {
  return randomUUID();
}

export function variantLabel(variant: OutreachVariant, project?: string): string {
  if (variant === "resume") return "resume";
  if (variant === "freelance") return "freelance lead";
  if (variant === "academic") return "academic";
  if (variant === "project" && project) return project;
  return "";
}

export function buildAlertText(input: {
  slug: string;
  variant: OutreachVariant;
  project?: string;
  channel?: string | null;
  openedAt?: Date;
  location: string;
  device: string;
  opensToday: number;
  newCity: boolean;
  spread?: boolean;
  distinctVisitors?: number;
}): string {
  const label = variantLabel(input.variant, input.project);
  const lines = [
    `Outreach open: ${input.slug}${label ? ` (${label})` : ""}`,
    `Time: ${formatIst(input.openedAt)} IST`,
    `Location: ${input.location}`,
    `Device: ${input.device}`,
    `Opens today: ${input.opensToday}`,
  ];
  if (input.channel) lines.push(`Channel: ${input.channel}`);
  if (input.opensToday >= HOT_OPEN_THRESHOLD) {
    lines.push("Flag: 3+ opens today");
  }
  if (input.newCity) {
    lines.push("Flag: new city (possible forward)");
  }
  if (input.spread) {
    lines.push(
      `Flag: hiring-team spread (${input.distinctVisitors ?? SPREAD_VISITOR_THRESHOLD} visitors in ${SPREAD_WINDOW_DAYS} days)`,
    );
  }
  return lines.join("\n");
}

export function outreachApiKey(): string {
  return process.env.OUTREACH_API_KEY?.trim() || "";
}

export function authorizeOutreachApi(request: Request): boolean {
  const expected = outreachApiKey();
  if (!expected) return false;
  const header = request.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  return token.length > 0 && safeEqual(token, expected);
}

export function sessionToken(): string {
  const key = outreachApiKey();
  if (!key) return "";
  return createHmac("sha256", key).update("outreach-session").digest("hex");
}

export function readCookie(request: Request, name: string): string {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

export function hasOutreachSession(request: Request): boolean {
  const expected = sessionToken();
  const actual = readCookie(request, SESSION_COOKIE);
  return Boolean(expected) && safeEqual(actual, expected);
}

export function isIgnoredBrowser(request: Request): boolean {
  return readCookie(request, IGNORE_COOKIE) === "1";
}

export function slugFromCompanyName(name: string): string | null {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  return isValidSlug(slug) ? slug : null;
}

export function buildReadyLinks(slug: string, origin = "https://buildwithfaizan.in") {
  const base = origin.replace(/\/$/, "");
  return {
    email: `${base}/go/${slug}?via=email`,
    linkedin: `${base}/go/${slug}?via=linkedin`,
    resume: `${base}/go/${slug}/resume?via=resume`,
  };
}

export function parseLinkCommand(text: string): string | null {
  const match = text.trim().match(/^\/link(?:@\w+)?(?:\s+(.+))?$/i);
  if (!match) return null;
  return (match[1] ?? "").trim();
}

function safeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

export type OpenBucket = {
  weekday: number;
  hour: number;
  opens: number;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function bestOpenWindows(buckets: OpenBucket[], minSample = BEST_TIME_MIN_SAMPLE): string[] {
  const total = buckets.reduce((sum, bucket) => sum + bucket.opens, 0);
  if (total < minSample) return [];
  return [...buckets]
    .filter((bucket) => bucket.opens > 0)
    .sort((a, b) => b.opens - a.opens || a.weekday - b.weekday || a.hour - b.hour)
    .slice(0, 3)
    .map((bucket) => {
      const day = WEEKDAYS[bucket.weekday] ?? "Day";
      const start = String(bucket.hour).padStart(2, "0");
      const end = String((bucket.hour + 1) % 24).padStart(2, "0");
      return `${day} ${start}:00-${end}:00 IST (${bucket.opens} opens)`;
    });
}

export function extractGoSlugs(text: string): string[] {
  const matches = text.matchAll(/\/go\/([a-z0-9]+(?:-[a-z0-9]+)*)/gi);
  const slugs: string[] = [];
  for (const match of matches) {
    const slug = (match[1] ?? "").toLowerCase();
    if (isValidSlug(slug) && !slugs.includes(slug)) slugs.push(slug);
  }
  return slugs;
}

export function sanitizeEngagementList(values: unknown, allow: readonly string[], max = 8): string[] {
  if (!Array.isArray(values)) return [];
  const allowed = new Set(allow);
  const out: string[] = [];
  for (const value of values) {
    if (typeof value !== "string") continue;
    const item = value.trim().toLowerCase();
    if (!allowed.has(item) || out.includes(item)) continue;
    out.push(item);
    if (out.length >= max) break;
  }
  return out;
}

export function clampDwellMs(value: unknown): number {
  const dwell = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(dwell) || dwell < 0) return 0;
  return Math.min(Math.round(dwell), 30 * 60 * 1000);
}

export function buildEngagementText(input: {
  slug: string;
  channel?: string | null;
  variant?: string | null;
  sections: string[];
  clicks: string[];
  dwellMs: number;
}): string {
  const seconds = Math.max(1, Math.round(input.dwellMs / 1000));
  const lines = [
    `Visit summary: ${input.slug}${input.variant && input.variant !== "portfolio" ? ` (${input.variant})` : ""}`,
    `Time on page: ~${seconds}s`,
    `Sections: ${input.sections.length ? input.sections.join(", ") : "none recorded"}`,
    `Clicks: ${input.clicks.length ? input.clicks.join(", ") : "none"}`,
  ];
  if (input.channel) lines.push(`Channel: ${input.channel}`);
  return lines.join("\n");
}

function withChannel(parsed: ParsedOutreachPath, channel: Channel | null): ParsedOutreachPath {
  return channel ? { ...parsed, channel } : parsed;
}

function decodeHeader(value: string | null): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value.replace(/\+/g, " ")).trim();
  } catch {
    return value.trim();
  }
}

function sanitizePlace(value: string): string {
  return value.replace(/[^\p{L}\p{N} .'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 80);
}
