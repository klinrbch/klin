import { getMarket } from "@/lib/live";
import { hasDb, recordSnapshot } from "@/lib/db";

// Runs on a schedule (vercel.json) so price history keeps growing on quiet days.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  if (!hasDb) return Response.json({ ok: false, reason: "no database" });
  const market = await getMarket();
  await recordSnapshot(market.offers);
  return Response.json({ ok: true, offers: market.offers.length, sources: market.sources.map((s) => ({ id: s.providerId, ok: s.ok, count: s.count })) });
}
