import { createHmac } from "node:crypto";
import { homepageUrl } from "./outreach-host";

export { GO_HOST, HOME_URL, homepageUrl, isGoHost, rewriteGoPath } from "./outreach-host";

export const DEFAULT_TELEGRAM_CHAT_ID = "717556367";
export const DEDUPE_WINDOW_MS = 5 * 60 * 1000;
export const ALERT_WINDOW_MS = 10 * 60 * 1000;
export const GLOBAL_ALERT_LIMIT = 20;
export const SLUG_ALERT_LIMIT = 8;
export const HOT_OPEN_THRESHOLD = 3;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 48;

const BOT_UA =
  /bot|crawler|spider|crawling|preview|slurp|facebookexternalhit|facebot|linkedinbot|slackbot|twitterbot|telegrambot|discordbot|embedly|quora link preview|pinterest|redditbot|applebot|google-inspectiontool|googleother|bingpreview|yandex|baiduspider|duckduckbot|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|anthropic|ccbot|ia_archiver|archive\.org_bot|skypeuripreview|vkshare|outbrain|yahoo! slurp|mediapartners-google|adsbot|apis-google|feedfetcher|google-read-aloud|google-structured-data|storebot|chrome-lighthouse|pingdom|uptimerobot|statuscake|headlesschrome|phantomjs|prerender|vercel-screenshot|vercelbot|python-requests|go-http-client|curl\/|wget\/|httpie|libwww|scrapy|http_request|java\/|okhttp|axios\/|node-fetch|undici|postman|insomnia|^whatsapp\//i;

export type OutreachVariant = "portfolio" | "resume";

export type ParsedOutreachPath = {
  slug: string;
  variant: OutreachVariant;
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

export function parseOutreachPath(parts: string[] | undefined): ParsedOutreachPath | null {
  if (!parts || parts.length === 0 || parts.length > 2) return null;
  const slug = normalizeSlug(parts[0] ?? "");
  if (!isValidSlug(slug)) return null;
  if (parts.length === 1) return { slug, variant: "portfolio" };
  if (normalizeSlug(parts[1] ?? "") === "resume") return { slug, variant: "resume" };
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
): string {
  const home = homepageUrl(requestUrl, hostHeader);
  return variant === "resume" ? resumeDestination(home) : home;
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

export function buildAlertText(input: {
  slug: string;
  variant: OutreachVariant;
  openedAt?: Date;
  location: string;
  device: string;
  opensToday: number;
  newCity: boolean;
}): string {
  const lines = [
    `Outreach open: ${input.slug}${input.variant === "resume" ? " (resume)" : ""}`,
    `Time: ${formatIst(input.openedAt)} IST`,
    `Location: ${input.location}`,
    `Device: ${input.device}`,
    `Opens today: ${input.opensToday}`,
  ];
  if (input.opensToday >= HOT_OPEN_THRESHOLD) {
    lines.push("Flag: 3+ opens today");
  }
  if (input.newCity) {
    lines.push("Flag: new city (possible forward)");
  }
  return lines.join("\n");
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
