import type { Metadata } from "next";
import { RentHandoff } from "./RentHandoff";

export const metadata: Metadata = { title: "Rent GPUs" };

export default async function RentPage({ searchParams }: { searchParams: Promise<{ offer?: string; nodes?: string; hours?: string }> }) {
  const sp = await searchParams;
  return (
    <section className="wrap page-head">
      <RentHandoff offerId={sp.offer ?? ""} nodes={Number(sp.nodes) || 1} hours={Math.ceil(Number(sp.hours) || 8)} />
    </section>
  );
}
