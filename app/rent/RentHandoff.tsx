"use client";
import { useState } from "react";
import Link from "next/link";
import { gpuById, offers, providerById } from "@/lib/data";
import { runCost, rate, usd } from "@/lib/cost";

type Offer = (typeof offers)[number];

export function RentHandoff({ offerId, nodes, hours }: { offerId: string; nodes: number; hours: number }) {
  const offer = offers.find((o) => o.id === offerId);
  if (!offer) {
    return (
      <div className="stack">
        <h1>Pick a GPU first</h1>
        <p className="lede">That offer is no longer listed. Choose one from the market or plan a job.</p>
        <p><Link className="btn" href="/market">Open the market</Link></p>
      </div>
    );
  }
  return <Handoff offer={offer} n0={nodes} h0={hours} />;
}

// KLIN never takes payment. This page tells the user exactly what to pick,
// then sends them to the provider's own site to rent and pay there.
function Handoff({ offer, n0, h0 }: { offer: Offer; n0: number; h0: number }) {
  const [nodes, setNodes] = useState(Math.min(Math.max(1, n0), offer.available));
  const [hours, setHours] = useState(Math.max(1, h0));
  const [copied, setCopied] = useState(false);
  const g = gpuById(offer.gpuId), p = providerById(offer.providerId);
  const gpus = offer.gpuCount * nodes;
  const cost = runCost({ offer, nodes, hours, storageGb: 100, egressGb: 0 });
  const summary = `${gpus}x ${g.name} (${g.vramGb} GB each), region ${offer.region}, about ${hours} hours, around ${rate(offer.pricePerGpuHour)} per GPU-hour`;

  async function copy() {
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="split" style={{ gridTemplateColumns: "1.2fr 1fr" }}>
      <div className="stack" style={{ ["--gap" as string]: "22px" }}>
        <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>Rent {gpus}x {g.name} on {p.name}</h1>
        <p className="lede">You rent and pay on {p.name}&apos;s own site. KLIN never handles your money and takes no fee.</p>
        <div className="fields">
          <div>
            <label htmlFor="r-nodes">Nodes of {offer.gpuCount}x {g.name}</label>
            <input id="r-nodes" type="number" min={1} max={offer.available} value={nodes} onChange={(e) => setNodes(Math.max(1, Math.floor(Number(e.target.value))))} />
          </div>
          <div>
            <label htmlFor="r-hours">Hours</label>
            <input id="r-hours" type="number" min={1} value={hours} onChange={(e) => setHours(Math.max(1, Math.floor(Number(e.target.value))))} />
          </div>
        </div>
        <div className="card stack">
          <h2 style={{ fontSize: "1.25rem" }}>What to pick on {p.name}</h2>
          <ol style={{ margin: 0, paddingLeft: 20 }}>
            <li>Sign in or create a {p.name} account, and add credit if it asks.</li>
            <li>Choose <b>{g.name}</b> with <b>{gpus} GPU{gpus > 1 ? "s" : ""}</b>{offer.region !== "Global" && <> in <b>{offer.region}</b></>}.</li>
            <li>Add about 100 GB of disk, pick your image, and start it.</li>
            <li>Stop it when you&apos;re done. Most providers bill by the minute or hour.</li>
          </ol>
          <p><button type="button" className="chip" onClick={copy}>{copied ? "Copied" : "Copy this setup"}</button></p>
        </div>
      </div>

      <aside className="card stack" style={{ ["--gap" as string]: "18px", position: "sticky", top: 20 }}>
        <h2 style={{ fontSize: "1.4rem" }}>Estimated cost</h2>
        <dl className="receipt">
          <dt>GPU time, {gpus} GPUs × {hours} h</dt><dd>{usd(cost.compute)}</dd>
          <dt>Disk, 100 GB</dt><dd>{usd(cost.storage)}</dd>
          <dt className="sum">Estimate</dt><dd className="sum">{usd(cost.total)}</dd>
        </dl>
        <a className="btn" href={p.deployUrl} target="_blank" rel="noreferrer">Continue to {p.name}</a>
        <p className="small muted">Opens {p.name} in a new tab. The final price is whatever {p.name} shows at checkout. KLIN&apos;s prices are estimates.</p>
        <p className="small muted">After your run, come back and <Link href="/providers">see how {p.name} scores</Link> on reliability.</p>
      </aside>
    </div>
  );
}
