import type { Metadata } from "next";
import { MarketTable } from "./MarketTable";

export const metadata: Metadata = { title: "GPU market" };

export default function MarketPage() {
  return (
    <>
      <section className="wrap page-head">
        <h1>GPU market</h1>
        <p className="lede">Every offer in one table, priced per GPU-hour. Confirmed prices come from live listings. Catalog prices are a provider&apos;s published starting rate and may change at checkout.</p>
      </section>
      <section className="wrap">
        <MarketTable />
      </section>
    </>
  );
}
