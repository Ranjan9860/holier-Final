import { allowIndexing } from "@/lib/indexing";
import { siteUrl } from "@/lib/site";
import { getSitemapEntries, type SitemapEntry } from "@/lib/sitemap-data";

export const dynamic = "force-dynamic";

const line = (origin: string, { path, title, description }: SitemapEntry) =>
  `- [${title}](${origin}${path === "/" ? "" : path})${description ? `: ${description}` : ""}`;

/** llms.txt: a plain-text map of the public site for AI assistants (https://llmstxt.org). */
export async function GET() {
  const origin = siteUrl();
  if (!origin || !allowIndexing()) return new Response("Not found", { status: 404 });

  const { pages, categories, products } = await getSitemapEntries();
  const section = (heading: string, entries: SitemapEntry[]) => `## ${heading}\n${entries.map((entry) => line(origin, entry)).join("\n")}`;
  const body = [
    "# Holier",
    "> Holier is a luxury lingerie brand. Browse the collections, categories and products below.",
    section("Pages", pages),
    section("Categories", categories),
    section("Optional", products),
  ].join("\n\n");

  return new Response(`${body}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
