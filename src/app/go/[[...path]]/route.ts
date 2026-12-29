import { existsSync } from "node:fs";
import { join } from "node:path";
import { after } from "next/server";
import { destinationFor, homepageUrl, parseOutreachPath, shouldIgnoreOpen } from "@/lib/outreach";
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
  const parsed = parseOutreachPath(path);
  const destination = resolveDestination(parsed?.variant ?? "portfolio", request);
  const response = redirect(destination);

  if (track && parsed && !shouldIgnoreOpen(request)) {
    const job = trackOutreachOpen({
      request,
      slug: parsed.slug,
      variant: parsed.variant,
    });
    after(() => job);
  }

  return response;
}

function resolveDestination(variant: "portfolio" | "resume", request: Request) {
  if (variant === "resume") {
    const localResume = localResumeUrl(request);
    if (localResume) return localResume;
  }
  return destinationFor(variant, request.url, request.headers.get("host"));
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

function redirect(location: string) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      "Cache-Control": "no-store, max-age=0",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
