import type { Metadata } from "next";
import { offers, providers } from "@/lib/data";

export const metadata: Metadata = { title: "Provider scores" };

// Score out of 100: start at 100, lose 4 points per 1% of runs interrupted,
// and 2 points per 1% the real bill differed from KLIN's estimate.
function score(interruptionRate: number, accuracy: number) {
  return Math.max(0, Math.round(100 - interruptionRate * 400 - Math.abs(accuracy - 1) * 200));
}

export default function ProvidersPage() {
  const rows = providers
    .map((p) => ({ ...p, score: score(p.interruptionRate, p.estimateAccuracy), offers: offers.filter((o) => o.providerId === p.id).length }))
    .sort((a, b) => b.score - a.score);

  return (
    <>
      <section className="wrap page-head">
        <h1>Provider scores</h1>
        <p className="lede">Scores come from runs KLIN users logged after they finished: how often a run was interrupted, and how close the real bill was to KLIN&apos;s estimate.</p>
      </section>
      <section className="wrap stack" style={{ ["--gap" as string]: "16px" }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Provider</th><th>Type</th><th className="num">Score</th><th className="num">Runs logged</th><th className="num">Interrupted</th><th className="num">Real bill vs estimate</th><th className="num">Median start</th><th className="num">Offers</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td><a href={p.url} target="_blank" rel="noreferrer">{p.name}</a></td>
                  <td>{p.kind}</td>
                  <td className="num"><span className={`tag ${p.score >= 90 ? "good" : p.score >= 75 ? "hot" : "bad"}`}>{p.score}</span></td>
                  <td className="num">{p.runsLogged}</td>
                  <td className="num">{(p.interruptionRate * 100).toFixed(1)}%</td>
                  <td className="num">{p.estimateAccuracy >= 1 ? "+" : ""}{((p.estimateAccuracy - 1) * 100).toFixed(0)}%</td>
                  <td className="num">{p.medianStartMinutes} min</td>
                  <td className="num">{p.offers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">
          How the score works: start at 100, take off 4 points for each 1% of runs interrupted, and 2 points for each 1% the real bill differed from the estimate. Providers with fewer than 50 logged runs should be read with care.
        </p>
      </section>
    </>
  );
}
