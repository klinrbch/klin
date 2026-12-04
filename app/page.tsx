import Link from "next/link";
import { Composer } from "@/components/Composer";
import { TokenCA } from "@/components/TokenCA";
import { LineChart } from "@/components/LineChart";
import { providerById, providers } from "@/lib/data";
import { getMarket } from "@/lib/live";
import { getHistory, hasDb, listOpenCalls } from "@/lib/db";
import { lowsByGpu } from "@/lib/summary";
import { rate } from "@/lib/cost";

export const revalidate = 600;

export default async function Home() {
  const [market, history, calls] = await Promise.all([
    getMarket(),
    getHistory(60).catch(() => ({}) as Awaited<ReturnType<typeof getHistory>>),
    listOpenCalls().catch(() => []),
  ]);
  const lows = lowsByGpu(market.offers);
  const h100 = history.h100 ?? [];
  const liveSources = market.sources.filter((s) => s.mode === "live" && s.ok).length;

  return (
    <>
      <section className="wrap page-head">
        <h1 style={{ maxWidth: "14ch" }}>Tell us the job. We&apos;ll find the GPUs.</h1>
        <p className="lede">
          Describe what you want to run, your deadline and your budget. KLIN prices it against {market.offers.length} offers from {providers.length} clouds and hands you three plans.
        </p>
      </section>

      <section className="wrap">
        <Composer offers={market.offers} />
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
              <p className="muted">Every total includes storage and download fees, priced from {liveSources} live feeds and published rates.</p>
            </li>
            <li>
              <h3>Rent on the provider</h3>
              <p className="muted">KLIN tells you exactly what to pick, then sends you to the provider to rent and pay. No KLIN fee, and KLIN never holds your money.</p>
            </li>
            <li>
              <h3>Report how it went</h3>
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
              GPU prices move every hour. Price radar records the cheapest live rate for each GPU and tells you when your target price shows up.
            </p>
            <p><Link className="btn ghost" href="/radar">Open price radar</Link></p>
          </div>
          {h100.length >= 2 ? (
            <div className="card">
              <p className="small"><b>H100</b>, cheapest and median live price per GPU-hour</p>
              <LineChart points={h100} height={200} compact />
            </div>
          ) : (
            <ul className="list card" aria-label="Cheapest price right now">
              {lows.slice(0, 6).map(({ gpu, best }) => (
                <li key={gpu.id}>
                  <span>{gpu.name}<br /><span className="small muted">{providerById(best.providerId).name}, {best.region}</span></span>
                  <span><b>{rate(best.pricePerGpuHour)}</b><span className="small muted">/GPU-hr</span></span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <div className="stack">
            <h2>Post a job, let KLIN watch</h2>
            <p className="muted">
              Post an open call with the hardware you need and the most you&apos;ll pay per GPU-hour. KLIN checks it against every live price and shows when a match turns up.
            </p>
            <p><Link className="btn ghost" href="/open-calls">See open calls</Link></p>
          </div>
          {calls.length ? (
            <ul className="list card">
              {calls.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <span>{c.title}<br /><span className="small muted">{c.job}</span></span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="card stack">
              <p className="muted">{hasDb ? "No open calls yet. Be the first to post one." : "Open calls open to everyone once the database is connected."}</p>
            </div>
          )}
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <div className="stack">
            <h2>Know who stays up</h2>
            <p className="muted">Provider scores come from runs people report, not from the providers&apos; own claims.</p>
            <p><Link className="btn ghost" href="/providers">See every provider</Link></p>
          </div>
          <ul className="list card">
            {market.sources.slice(0, 5).map((s) => (
              <li key={s.providerId}>
                <span>{providerById(s.providerId).name}</span>
                <span className="small muted">{s.mode === "live" ? (s.ok ? `${s.count} live offers` : "Live feed down right now") : `${s.count} listed prices`}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
