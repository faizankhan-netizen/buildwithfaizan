import { existsSync } from "node:fs";
import { join } from "node:path";
import { after } from "next/server";
import {
  VISIT_COOKIE,
  destinationFor,
  homepageUrl,
  landsOnPortfolio,
  newVisitId,
  isIgnoredBrowser,
  parseOutreachPath,
  shouldIgnoreOpen,
} from "@/lib/outreach";
import { trackOutreachOpen } from "@/lib/outreach-track";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

type RouteContext = {
  params: Promise<{ path?: string[] }>;
};

export async function GET(request: Request, context: RouteContext) {
  return handleOpen(request, context, true);
}

export async function HEAD(request: Request, context: RouteContext) {
  return handleOpen(request, context, false);
}

async function handleOpen(request: Request, context: RouteContext, track: boolean) {
  const { path } = await context.params;
  const via = new URL(request.url).searchParams.get("via");
  const parsed = parseOutreachPath(path, via);
  const destination = resolveDestination(parsed, request);
  const trackable = Boolean(track && parsed && !shouldIgnoreOpen(request) && !isIgnoredBrowser(request));
  const visitId =
    trackable && landsOnPortfolio(destination, request.url, request.headers.get("host"))
      ? newVisitId()
      : null;
  const response = redirect(destination, visitId, request);

  if (trackable && parsed) {
    const job = trackOutreachOpen({
      request,
      slug: parsed.slug,
      variant: parsed.variant,
      project: parsed.project,
      channel: parsed.channel,
      destination,
      visitId,
    });
    after(() => job);
  }

  return response;
}

function resolveDestination(
  parsed: ReturnType<typeof parseOutreachPath>,
  request: Request,
) {
  const variant = parsed?.variant ?? "portfolio";
  if (variant === "resume") {
    const localResume = localResumeUrl(request);
    if (localResume) return localResume;
  }
  return destinationFor(variant, request.url, request.headers.get("host"), parsed?.project);
}

function localResumeUrl(request: Request): string | null {
  const publicDir = join(process.cwd(), "public");
  for (const name of ["resume.pdf", "Faizan-Khan-Resume.pdf", "faizan-khan-resume.pdf"]) {
    if (existsSync(join(publicDir, name))) {
      return new URL(`/${name}`, homepageUrl(request.url, request.headers.get("host"))).toString();
    }
  }
  return null;
}

function redirect(location: string, visitId: string | null, request: Request) {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store, max-age=0",
    "X-Robots-Tag": "noindex, nofollow",
  });
  if (visitId) {
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    headers.append(
      "Set-Cookie",
      `${VISIT_COOKIE}=${visitId}; Path=/; Max-Age=7200; SameSite=Lax${secure}`,
    );
  }
  return new Response(null, { status: 302, headers });
}
