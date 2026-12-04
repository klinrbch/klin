import type { Metadata } from "next";
import { Composer } from "@/components/Composer";
import { getMarket } from "@/lib/live";

export const metadata: Metadata = { title: "Plan a job", description: "Describe a training or serving job in plain words and get priced GPU plans from live provider prices." };

export default async function ComposePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [{ q }, market] = await Promise.all([searchParams, getMarket()]);
  return (
    <>
      <section className="wrap page-head">
        <h1>Plan a job</h1>
        <p className="lede">Write it the way you would tell a colleague. KLIN shows what it understood, the three best plans, and every other option with its full cost.</p>
      </section>
      <section className="wrap">
        <Composer offers={market.offers} initial={q?.slice(0, 400)} full />
      </section>
    </>
  );
}
