import { NextRequest, NextResponse } from "next/server";
import { allowIndexing, isPrivatePath } from "@/lib/indexing";
import type { CmsRedirect } from "@/lib/cms";

/** How long this process keeps the rule list before asking /api/cms-redirects again (that route is purged by the webhook). */
const RULES_TTL_MS = 30_000;
let rules: Map<string, CmsRedirect> = new Map();
let loadedAt = 0;

const normalise = (path: string) => (path.toLowerCase().replace(/\/+$/, "") || "/");

async function loadRules(origin: string) {
  if (Date.now() - loadedAt < RULES_TTL_MS) return;
  loadedAt = Date.now();
  try {
    const response = await fetch(`${origin}/api/cms-redirects`, { signal: AbortSignal.timeout(2_000) });
    if (response.ok) {
      rules = new Map(((await response.json()) as CmsRedirect[]).map((rule) => [normalise(rule.from), rule]));
    }
  } catch {
    // keep the previous rules; a failed refresh must never block page loads
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, origin } = request.nextUrl;

  if (["GET", "HEAD"].includes(request.method) && !pathname.startsWith("/api/")) {
    await loadRules(origin);
    const rule = rules.get(normalise(pathname));
    if (rule && normalise(rule.to) !== normalise(pathname)) {
      return NextResponse.redirect(new URL(rule.to, origin), rule.status);
    }
  }

  const response = NextResponse.next();
  if (!allowIndexing() || isPrivatePath(pathname)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet, noimageindex");
  }
  return response;
}

export const config = { matcher: "/((?!_next/static|_next/image).*)" };
