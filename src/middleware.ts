import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { homepageUrl, isGoHost, rewriteGoPath } from "@/lib/outreach-host";

export function middleware(request: NextRequest) {
  const host = request.headers.get("host");
  if (!isGoHost(host)) return NextResponse.next();

  const rewritten = rewriteGoPath(request.nextUrl.pathname);
  if (rewritten === "/") {
    return NextResponse.redirect(homepageUrl(request.url, host), 302);
  }
  if (!rewritten) {
    return NextResponse.redirect(homepageUrl(request.url, host), 302);
  }

  const url = request.nextUrl.clone();
  url.pathname = rewritten;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
