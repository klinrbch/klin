import type { Metadata } from "next";
import { OpenCalls } from "./OpenCalls";

export const metadata: Metadata = { title: "Open calls" };

export default function OpenCallsPage() {
  return (
    <>
      <section className="wrap page-head">
        <h1>Open calls</h1>
        <p className="lede">
          Post a job and let suppliers compete for it. Your maximum budget is encrypted in your browser before it leaves your device. Suppliers never see it, and neither does KLIN. When the call closes, the lowest bid under your ceiling wins.
        </p>
      </section>
      <section className="wrap">
        <OpenCalls />
      </section>
    </>
  );
}
