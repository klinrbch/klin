import { gpuById, offers, providerById } from "@/lib/data";

// GET /api/v1/offers?gpu=h100&maxPrice=2.5
export async function GET(request: Request) {
  const url = new URL(request.url);
  const gpu = url.searchParams.get("gpu");
  const maxPrice = Number(url.searchParams.get("maxPrice")) || Infinity;
  const data = offers
    .filter((o) => (!gpu || o.gpuId === gpu) && o.pricePerGpuHour <= maxPrice)
    .map((o) => ({ ...o, gpuName: gpuById(o.gpuId).name, vramGb: gpuById(o.gpuId).vramGb, providerName: providerById(o.providerId).name }));
  return Response.json({ sample: true, count: data.length, offers: data });
}
