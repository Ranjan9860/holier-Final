import { getRedirects } from "@/lib/cms";

/** Internal feed for proxy.ts, which cannot read the tagged data cache itself. Purged by the `redirects` tag. */
export async function GET() {
  return Response.json((await getRedirects()) ?? []);
}
