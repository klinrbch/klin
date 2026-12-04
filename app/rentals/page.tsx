import type { Metadata } from "next";
import { Rentals } from "./Rentals";

export const metadata: Metadata = { title: "My rentals" };

export default function RentalsPage() {
  return (
    <>
      <section className="wrap page-head">
        <h1>My rentals</h1>
        <p className="lede">GPU orders placed from this browser.</p>
      </section>
      <section className="wrap"><Rentals /></section>
    </>
  );
}
