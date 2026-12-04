import type { Metadata } from "next";
import { Checkout } from "./Checkout";

export const metadata: Metadata = { title: "Rent GPUs" };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ offer?: string; nodes?: string; hours?: string }> }) {
  const sp = await searchParams;
  return (
    <section className="wrap page-head">
      <Checkout offerId={sp.offer ?? ""} nodes={Number(sp.nodes) || 1} hours={Math.ceil(Number(sp.hours) || 8)} />
    </section>
  );
}
