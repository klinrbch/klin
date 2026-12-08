import type { Metadata } from "next";

export const metadata: Metadata = { title: "Docs" };

export default function DocsPage() {
  return (
    <>
      <section className="wrap page-head">
        <h1>Docs</h1>
        <p className="lede">The KLIN API is read only. Agents and scripts can browse offers and price a job, but nothing here can book or spend.</p>
      </section>
      <section className="wrap stack" style={{ maxWidth: 820, ["--gap" as string]: "18px" }}>
        <h2>Price a job</h2>
        <p>Send a plain-language job description. You get back what KLIN understood and the three best plans with a cost breakdown.</p>
        <pre><code>{`GET /api/v1/plan?q=LoRA a 70B model on 10k examples within 2 days

{
  "spec": { "task": "lora", "paramsB": 70, "deadlineHours": 48, ... },
  "memoryNeedGb": 188,
  "plans": {
    "cheapest": { "provider": "...", "gpus": "8x ...", "hours": 2.4, "totalUsd": 5.1 },
    "balanced": { ... },
    "fastest":  { ... }
  }
}`}</code></pre>

        <h2 style={{ paddingTop: 24 }}>List offers</h2>
        <p>Filter by GPU and maximum price per GPU-hour.</p>
        <pre><code>{`GET /api/v1/offers?gpu=h100&maxPrice=2.5`}</code></pre>

        <h2 style={{ paddingTop: 24 }}>Provider scores</h2>
        <pre><code>{`GET /api/v1/providers`}</code></pre>

        <h2 style={{ paddingTop: 24 }}>GPU ids</h2>
        <p><code>b200</code>, <code>h200</code>, <code>h100</code>, <code>mi300x</code>, <code>rtxpro6000</code>, <code>a100</code>, <code>l40s</code>, <code>a6000</code>, <code>rtx5090</code>, <code>rtx4090</code>, <code>l4</code></p>

        <p className="notice" style={{ marginTop: 32 }}>Live prices refresh every 10 minutes. Each offer says whether its price is <code>Live</code> (from the provider&apos;s feed) or <code>Listed</code> (its published rate), and when it was checked.</p>
      </section>
    </>
  );
}
