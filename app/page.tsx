import Link from "next/link";
import { Composer } from "@/components/Composer";
import { TokenCA } from "@/components/TokenCA";
import { LineChart } from "@/components/LineChart";
import { offers, openCalls, priceHistory, providers } from "@/lib/data";

export default function Home() {
  const h100 = priceHistory("h100");
  const first = h100[0].median, last = h100[h100.length - 1].median;
  const change = ((last - first) / first) * 100;
  const topProviders = [...providers].sort((a, b) => a.interruptionRate - b.interruptionRate).slice(0, 4);

  return (
    <>
      <section className="wrap page-head">
        <h1 style={{ maxWidth: "14ch" }}>Tell us the job. We&apos;ll find the GPUs.</h1>
        <p className="lede">
          Describe what you want to run, your deadline and your budget. KLIN checks {offers.length} offers across {providers.length} clouds and hands you three priced plans.
        </p>
      </section>

      <section className="wrap">
        <Composer />
      </section>

      <section className="wrap" style={{ marginTop: 40, maxWidth: 760, marginLeft: "max(0px, calc((100vw - var(--wrap)) / 2))" }}>
        <TokenCA compact />
      </section>

      <section className="band" style={{ marginTop: 72 }}>
        <div className="wrap">
          <h2>How KLIN works</h2>
          <ol className="steps">
            <li>
              <h3>Describe the job</h3>
              <p className="muted">Model size, data, deadline and budget, in your own words. KLIN works out the GPU memory and hours it needs.</p>
            </li>
            <li>
              <h3>Compare priced plans</h3>
              <p className="muted">Every total includes storage and download fees, and is checked against real reliability from past runs.</p>
            </li>
            <li>
              <h3>Rent on the provider</h3>
              <p className="muted">KLIN tells you exactly what to pick, then sends you to the provider to rent and pay. No KLIN fee, and KLIN never holds your money.</p>
            </li>
            <li>
              <h3>Log how it went</h3>
              <p className="muted">Your real cost and any interruptions feed the provider scores everyone sees.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <div className="stack">
            <h2>Wait for the right price</h2>
            <p className="muted">
              H100 rates moved {change > 0 ? "up" : "down"} {Math.abs(change).toFixed(1)}% over the last 60 days, and weekends run cheaper. Price radar shows the history for each GPU and alerts you when your target price shows up.
            </p>
            <p><Link className="btn ghost" href="/radar">Open price radar</Link></p>
          </div>
          <div className="card">
            <p className="small"><b>H100 SXM</b>, median price per GPU-hour, last 60 days</p>
            <LineChart points={h100} height={200} compact />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <div className="stack">
            <h2>Big job? Let suppliers bid</h2>
            <p className="muted">
              Post an open call with a budget only you can see. It is encrypted in your browser. Suppliers bid before the deadline, and the lowest bid under your ceiling wins.
            </p>
            <p><Link className="btn ghost" href="/open-calls">See open calls</Link></p>
          </div>
          <ul className="list card">
            {openCalls.slice(0, 3).map((c) => (
              <li key={c.id}>
                <span>{c.title}<br /><span className="small muted">{c.gpus}</span></span>
                <span className="tag">{c.bids} sealed bids</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <div className="stack">
            <h2>Know who stays up</h2>
            <p className="muted">Provider scores come from runs people logged, not from the providers&apos; own claims.</p>
            <p><Link className="btn ghost" href="/providers">See all provider scores</Link></p>
          </div>
          <ul className="list card">
            {topProviders.map((p) => (
              <li key={p.id}>
                <span>{p.name}</span>
                <span className="small muted">{(p.interruptionRate * 100).toFixed(1)}% of {p.runsLogged} runs interrupted</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
