import type { Metadata } from "next";
import { Radar, type Now } from "./Radar";
import { getMarket } from "@/lib/live";
import { getHistory, hasDb } from "@/lib/db";
import { gpus } from "@/lib/data";

export const metadata: Metadata = { title: "Price radar", description: "Cheapest live GPU prices, their history, and alerts when your target price shows up." };
export const revalidate = 600;

export default async function RadarPage() {
  const [market, history] = await Promise.all([getMarket(), getHistory(90).catch(() => ({}))]);
  const now: Record<string, Now> = {};
  for (const g of gpus) {
    const live = market.offers.filter((o) => o.gpuId === g.id && o.priceType === "Live").sort((a, b) => a.pricePerGpuHour - b.pricePerGpuHour);
    if (!live.length) continue;
    const b = live[0];
    now[g.id] = {
      low: b.pricePerGpuHour,
      median: live[Math.floor(live.length / 2)].pricePerGpuHour,
      providerId: b.providerId,
      region: b.region,
      count: live.length,
      href: `/rent?offer=${encodeURIComponent(b.id)}&gpu=${b.gpuId}&count=${b.gpuCount}&nodes=1&hours=8`,
    };
  }
  return (
    <>
      <section className="wrap page-head">
        <h1>Price radar</h1>
        <p className="lede">The cheapest live price for each GPU, how it moved, which day tends to be cheapest, and a heads-up when your target price shows up.</p>
      </section>
      <section className="wrap">
        <Radar history={history} now={now} tracking={hasDb} />
      </section>
    </>
  );
}
