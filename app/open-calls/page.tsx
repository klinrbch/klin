import type { Metadata } from "next";
import { OpenCalls, type CallView } from "./OpenCalls";
import { getMarket } from "@/lib/live";
import { hasDb, listOpenCalls } from "@/lib/db";
import { gpus } from "@/lib/data";

export const metadata: Metadata = { title: "Open calls", description: "Post the GPUs you need and the most you'll pay. KLIN checks every live price against it." };
export const dynamic = "force-dynamic";

export default async function OpenCallsPage() {
  const [market, calls] = await Promise.all([getMarket(), listOpenCalls().catch(() => [])]);
  const views: CallView[] = calls.map((c) => {
    const best = market.offers.filter((o) => o.gpuId === c.gpuId).sort((a, b) => a.pricePerGpuHour - b.pricePerGpuHour)[0];
    return {
      ...c,
      best: best
        ? {
            price: best.pricePerGpuHour,
            providerId: best.providerId,
            live: best.priceType === "Live",
            href: `/rent?offer=${encodeURIComponent(best.id)}&gpu=${best.gpuId}&count=${best.gpuCount}&nodes=${Math.max(1, Math.ceil(c.gpuCount / best.gpuCount))}&hours=8`,
          }
        : null,
    };
  });
  return (
    <>
      <section className="wrap page-head">
        <h1>Open calls</h1>
        <p className="lede">
          Post the GPUs you need and the most you&apos;ll pay per GPU-hour. KLIN checks every live price against it and marks the call when a match shows up. Everyone can see open calls, so hosts and providers can see what people need.
        </p>
      </section>
      <section className="wrap">
        <OpenCalls calls={views} enabled={hasDb} gpus={gpus.map((g) => ({ id: g.id, name: g.name }))} />
      </section>
    </>
  );
}
