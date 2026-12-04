import type { Metadata } from "next";
import Link from "next/link";
import { RentHandoff } from "./RentHandoff";
import { getMarket } from "@/lib/live";

export const metadata: Metadata = { title: "Rent GPUs", robots: { index: false } };

type SP = { offer?: string; gpu?: string; count?: string; nodes?: string; hours?: string };

export default async function RentPage({ searchParams }: { searchParams: Promise<SP> }) {
  const [sp, market] = await Promise.all([searchParams, getMarket()]);
  let offer = market.offers.find((o) => o.id === sp.offer);
  let replaced = false;
  // Marketplace machines get rented out. Fall back to the cheapest similar offer from the same provider.
  if (!offer && sp.offer && sp.gpu) {
    const providerId = sp.offer.split("-")[0];
    const count = Number(sp.count) || 1;
    offer = market.offers
      .filter((o) => o.providerId === providerId && o.gpuId === sp.gpu)
      .sort((a, b) => Math.abs(a.gpuCount - count) - Math.abs(b.gpuCount - count) || a.pricePerGpuHour - b.pricePerGpuHour)[0];
    replaced = Boolean(offer);
  }
  return (
    <section className="wrap page-head">
      {offer ? (
        <RentHandoff offer={offer} replaced={replaced} nodes={Number(sp.nodes) || 1} hours={Math.ceil(Number(sp.hours) || 8)} />
      ) : (
        <div className="stack">
          <h1>Pick a GPU first</h1>
          <p className="lede">That offer is no longer listed. Choose one from the market or plan a job.</p>
          <p><Link className="btn" href="/market">Open the market</Link></p>
        </div>
      )}
    </section>
  );
}
