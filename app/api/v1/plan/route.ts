import { gpuById, providerById } from "@/lib/data";
import { parseJob, planJob, type Plan } from "@/lib/planner";
import { getMarket } from "@/lib/live";

const shape = (p?: Plan) =>
  p && {
    provider: providerById(p.offer.providerId).name,
    priceType: p.offer.priceType,
    offerId: p.offer.id,
    gpus: `${p.offer.gpuCount * p.nodes}x ${gpuById(p.offer.gpuId).name}`,
    hours: Number(p.hours.toFixed(2)),
    totalUsd: Number(p.cost.total.toFixed(2)),
    breakdown: { compute: Number(p.cost.compute.toFixed(2)), storage: Number(p.cost.storage.toFixed(2)), egress: Number(p.cost.egress.toFixed(2)) },
  };

// GET /api/v1/plan?q=Fine-tune an 8B model on 50k samples within 2 days under $100
// Read only: it plans and prices a job, it never books or spends anything.
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q");
  if (!q) return Response.json({ error: "Add a job description in the q parameter, for example ?q=LoRA a 70B model within 2 days" }, { status: 400 });
  const spec = parseJob(q);
  const market = await getMarket();
  const r = planJob(spec, market.offers);
  return Response.json({
    pricesUpdatedAt: market.updatedAt,
    spec,
    memoryNeedGb: Math.ceil(r.memoryNeedGb),
    offersChecked: r.considered,
    withinLimits: r.withinLimits,
    plans: { cheapest: shape(r.cheapest), balanced: shape(r.balanced), [r.secondLabel === "Fastest" ? "fastest" : "mostReliable"]: shape(r.fastest) },
  });
}
