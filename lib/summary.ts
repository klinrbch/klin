import { gpus, type Offer } from "./data";

// Cheapest live price and how many live offers there are, per GPU model.
export function lowsByGpu(offers: Offer[]) {
  return gpus
    .map((g) => {
      const live = offers.filter((o) => o.gpuId === g.id && o.priceType === "Live");
      const any = offers.filter((o) => o.gpuId === g.id);
      const best = [...(live.length ? live : any)].sort((a, b) => a.pricePerGpuHour - b.pricePerGpuHour)[0];
      return { gpu: g, best, liveCount: live.length, count: any.length };
    })
    .filter((x) => x.best);
}

export function ago(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
}
