import type { Metadata } from "next";
import { checkedLabel, gpuById, gpus, providers } from "@/lib/data";
import { getMarket } from "@/lib/live";
import { hasDb, MIN_REPORTERS, providerStats } from "@/lib/db";
import { rate } from "@/lib/cost";
import { ReportRun } from "./ReportRun";

export const metadata: Metadata = { title: "Providers", description: "Which GPU clouds KLIN compares, where their prices come from, and how they score on runs people reported." };
export const revalidate = 600;

// Score out of 100: start at 100, lose 4 points per 1% of runs interrupted,
// and 2 points per 1% the real bill differed from KLIN's estimate.
function score(interruptionRate: number, accuracy: number) {
  return Math.max(0, Math.round(100 - interruptionRate * 400 - Math.abs(accuracy - 1) * 200));
}

export default async function ProvidersPage() {
  const [market, stats] = await Promise.all([getMarket(), providerStats().catch(() => ({}) as Awaited<ReturnType<typeof providerStats>>)]);
  const rows = providers.map((p) => {
    const mine = market.offers.filter((o) => o.providerId === p.id);
    const src = market.sources.find((s) => s.providerId === p.id);
    const h100 = mine.filter((o) => o.gpuId === "h100").sort((a, b) => a.pricePerGpuHour - b.pricePerGpuHour)[0];
    const st = stats[p.id];
    return {
      ...p,
      offers: mine.length,
      ok: src?.ok ?? false,
      models: [...new Set(mine.map((o) => o.gpuId))].map((id) => gpuById(id).name),
      h100: h100?.pricePerGpuHour ?? null,
      st,
      score: st && st.interruptionRate != null && st.accuracy != null ? score(st.interruptionRate, st.accuracy) : null,
    };
  });

  return (
    <>
      <section className="wrap page-head">
        <h1>Providers</h1>
        <p className="lede">
          Where each provider&apos;s prices come from, and how it scores on runs KLIN users reported after they finished: how often a run was interrupted, and how close the real bill was to KLIN&apos;s estimate.
        </p>
      </section>
      <section className="wrap stack" style={{ ["--gap" as string]: "16px" }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Provider</th><th>Type</th><th>Prices</th><th className="num">Offers</th><th className="num">Cheapest H100</th><th className="num">Score</th><th className="num">Reports</th><th className="num">Interrupted</th><th className="num">Bill vs estimate</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td><a href={p.url} target="_blank" rel="noreferrer">{p.name}</a><br /><span className="small muted">{p.models.join(", ")}</span></td>
                  <td>{p.kind}</td>
                  <td>
                    {p.feed === "live" ? (
                      p.ok ? <span className="tag good">Live feed</span> : <span className="tag bad">Feed down</span>
                    ) : (
                      <>
                        <a className="small" href={p.pricingUrl} target="_blank" rel="noreferrer">Listed rates</a>
                        <br /><span className="small muted">Checked {checkedLabel(p.id)}</span>
                      </>
                    )}
                  </td>
                  <td className="num">{p.offers}</td>
                  <td className="num">{p.h100 != null ? rate(p.h100) : "n/a"}</td>
                  <td className="num">{p.score != null ? <span className={`tag ${p.score >= 90 ? "good" : p.score >= 75 ? "hot" : "bad"}`}>{p.score}</span> : <span className="small muted">{p.st?.reporters ?? 0} of {MIN_REPORTERS} people</span>}</td>
                  <td className="num">{p.st?.reports ?? 0}</td>
                  <td className="num">{p.st?.interruptionRate != null ? `${(p.st.interruptionRate * 100).toFixed(1)}%` : "n/a"}</td>
                  <td className="num">{p.st?.accuracy != null ? `${p.st.accuracy >= 1 ? "+" : ""}${((p.st.accuracy - 1) * 100).toFixed(0)}%` : "n/a"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">
          How the score works: start at 100, take off 4 points for each 1% of runs interrupted, and 2 points for each 1% the real bill differed from the estimate. Scores and rates show only once {MIN_REPORTERS} different network addresses have reported on a provider in the last 180 days, and each address counts once however many reports it sends.
        </p>
      </section>
      <section className="wrap" style={{ marginTop: 48 }} id="report">
        <ReportRun enabled={hasDb} providers={providers.map((p) => ({ id: p.id, name: p.name }))} gpus={gpus.map((g) => ({ id: g.id, name: g.name }))} />
      </section>
    </>
  );
}
