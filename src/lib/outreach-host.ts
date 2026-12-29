export const HOME_URL = "https://buildwithfaizan.in/";
export const GO_HOST = "go.buildwithfaizan.in";

export function isGoHost(hostHeader: string | null): boolean {
  const host = (hostHeader ?? "").split(":")[0]?.trim().toLowerCase() ?? "";
  if (host === GO_HOST) return true;
  const extra = process.env.OUTREACH_GO_HOST?.trim().toLowerCase();
  return Boolean(extra) && host === extra;
}

export function homepageUrl(requestUrl: string, hostHeader: string | null): string {
  const host = (hostHeader ?? "").split(":")[0]?.trim().toLowerCase() ?? "";
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".vercel.app") ||
    host.endsWith(".local")
  ) {
    return new URL("/", requestUrl).toString();
  }
  return HOME_URL;
}

export function rewriteGoPath(pathname: string): string | null {
  if (pathname === "/" || pathname === "") return "/";
  if (pathname.startsWith("/go/") || pathname === "/go") return pathname;
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/")) return null;
  return `/go${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}
