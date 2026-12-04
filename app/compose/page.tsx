import type { Metadata } from "next";
import { Composer } from "@/components/Composer";

export const metadata: Metadata = { title: "Plan a job" };

export default async function ComposePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return (
    <>
      <section className="wrap page-head">
        <h1>Plan a job</h1>
        <p className="lede">Write it the way you would tell a colleague. KLIN shows what it understood, the three best plans, and every other option with its full cost.</p>
      </section>
      <section className="wrap">
        <Composer initial={q} full />
      </section>
    </>
  );
}
