import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";

const secret = process.env.CMS_WEBHOOK_SECRET;
const MAX_AGE_SECONDS = 300;

type Notice = { event?: string; tags?: string[]; paths?: string[] };

function validSignature(timestamp: string, signature: string, body: string): boolean {
  if (!secret || Math.abs(Date.now() / 1000 - Number(timestamp)) > MAX_AGE_SECONDS) return false;
  const expected = Buffer.from(`sha256=${createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")}`);
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Receives the CMS webhook (Storefront > Content > Webhooks, type "Cache purge") and purges the tagged CMS data. */
export async function POST(request: Request) {
  const body = await request.text();
  const valid = validSignature(
    request.headers.get("x-cms-timestamp") ?? "",
    request.headers.get("x-cms-signature") ?? "",
    body,
  );
  if (!valid) return Response.json({ message: "Invalid signature" }, { status: 401 });

  let notice: Notice;
  try {
    notice = JSON.parse(body) as Notice;
  } catch {
    return Response.json({ message: "Invalid body" }, { status: 400 });
  }

  for (const tag of notice.tags ?? []) revalidateTag(tag, "max");
  for (const path of notice.paths ?? []) revalidatePath(path);
  return Response.json({ revalidated: true });
}
