import type { Metadata } from "next";
import { Radar } from "./Radar";

export const metadata: Metadata = { title: "Price radar" };

export default function RadarPage() {
  return (
    <>
      <section className="wrap page-head">
        <h1>Price radar</h1>
        <p className="lede">See how each GPU&apos;s price moved over the last 60 days, which day of the week is cheapest, and get told when your target price shows up.</p>
      </section>
      <section className="wrap">
        <Radar />
      </section>
    </>
  );
}
