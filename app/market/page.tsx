import type { Metadata } from "next";
import { MarketTable } from "./MarketTable";
import { getMarket } from "@/lib/live";
import { providerById } from "@/lib/data";
import { ago } from "@/lib/summary";

export const metadata: Metadata = { title: "GPU market", description: "Live GPU prices per GPU-hour from Vast.ai, Runpod and Akash, next to published rates from Lambda, Crusoe, Vultr and Scaleway." };
export const revalidate = 600;

export default async function MarketPage() {
  const market = await getMarket();
  const down = market.sources.filter((s) => !s.ok);
  return (
    <>
      <section className="wrap page-head">
        <h1>GPU market</h1>
        <p className="lede">Every offer in one table, priced per GPU-hour. Live prices come straight from each provider&apos;s public feed. Listed prices are a provider&apos;s published on-demand rate.</p>
        <p className="small muted">
          Prices checked {ago(market.updatedAt)} and refreshed every 10 minutes.
          {down.length > 0 && <> {down.map((s) => providerById(s.providerId).name).join(" and ")} didn&apos;t answer this time, so {down.length > 1 ? "their" : "its"} offers are missing.</>}
        </p>
      </section>
      <section className="wrap">
        <MarketTable offers={market.offers} />
      </section>
    </>
  );
}
