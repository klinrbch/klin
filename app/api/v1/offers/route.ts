import { gpuById, providerById } from "@/lib/data";
import { getMarket } from "@/lib/live";

// GET /api/v1/offers?gpu=h100&maxPrice=2.5&type=Live
export async function GET(request: Request) {
  const url = new URL(request.url);
  const gpu = url.searchParams.get("gpu");
  const type = url.searchParams.get("type");
  const maxPrice = Number(url.searchParams.get("maxPrice")) || Infinity;
  const market = await getMarket();
  const data = market.offers
    .filter((o) => (!gpu || o.gpuId === gpu) && (!type || o.priceType === type) && o.pricePerGpuHour <= maxPrice)
    .sort((a, b) => a.pricePerGpuHour - b.pricePerGpuHour)
    .map((o) => ({ ...o, gpuName: gpuById(o.gpuId).name, vramGb: gpuById(o.gpuId).vramGb, providerName: providerById(o.providerId).name }));
  return Response.json(
    { updatedAt: market.updatedAt, sources: market.sources.map(({ error, ...s }) => s), count: data.length, offers: data },
    { headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=600" } },
  );
}
