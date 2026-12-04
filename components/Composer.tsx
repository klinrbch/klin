"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { gpuById, providerById, type Offer } from "@/lib/data";
import { hoursLabel, parseJob, planJob, taskLabel, type JobSpec, type Plan } from "@/lib/planner";
import { rate, usd } from "@/lib/cost";

const EXAMPLES = [
  "Fine-tune Llama 3 8B on 50k samples, done by Friday, under $150",
  "LoRA a 70B model on 10k examples within 2 days",
  "Serve a 32B chat model in 4-bit for 30 days under $800",
  "Pre-train a 1B model from scratch within 5 days",
];

export function rentHref(p: { offer: Offer; nodes: number; hours: number }) {
  return `/rent?offer=${encodeURIComponent(p.offer.id)}&gpu=${p.offer.gpuId}&count=${p.offer.gpuCount}&nodes=${p.nodes}&hours=${Math.ceil(p.hours)}`;
}

function PlanCard({ label, plan, pick, note }: { label: string; plan?: Plan; pick?: boolean; note: string }) {
  if (!plan) return null;
  const p = providerById(plan.offer.providerId);
  const g = gpuById(plan.offer.gpuId);
  const gpuTotal = plan.offer.gpuCount * plan.nodes;
  return (
    <article className={`plan${pick ? " pick" : ""}`}>
      <h3>
        {label}
        {pick && <span className="tag good">Recommended</span>}
      </h3>
      <p className="small muted">{note}</p>
      <div className="total">{usd(plan.cost.total)}</div>
      <dl>
        <dt>Hardware</dt><dd>{gpuTotal}x {g.name}</dd>
        <dt>Provider</dt><dd>{p.name}, {plan.offer.region}</dd>
        <dt>Run time</dt><dd>{hoursLabel(plan.hours)}</dd>
        <dt>Rate</dt><dd>{rate(plan.offer.pricePerGpuHour)}/GPU-hr</dd>
        <dt>Host</dt><dd>{plan.offer.tier}{plan.offer.hostReliability != null && <>, {(plan.offer.hostReliability * 100).toFixed(1)}% uptime</>}</dd>
        <dt>Price</dt><dd>{plan.offer.priceType === "Live" ? "Live" : "Listed rate"}</dd>
      </dl>
      {!plan.fitsBudget && <span className="tag bad">Over your budget</span>}
      <div className="links">
        <Link className="btn" href={rentHref(plan)}>Rent on {p.name}</Link>
      </div>
    </article>
  );
}

export function Composer({ offers, initial, full = false }: { offers: Offer[]; initial?: string; full?: boolean }) {
  const [text, setText] = useState(initial || EXAMPLES[0]);
  // Deadlines like "by Friday" depend on the visitor's clock and time zone, so plans are worked out in the browser.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  const rules = useMemo(() => parseJob(text, now ?? new Date(0)), [text, now]);

  // Ask the AI reader once typing pauses. Until it answers, or if it can't, the keyword rules are used.
  const [ai, setAi] = useState<{ text: string; spec: JobSpec } | null>(null);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    if (!now) return;
    const q = text.trim();
    if (q.length < 3) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setReading(true);
      try {
        const d = new Date();
        const localTime = `${d.toISOString()} (${Intl.DateTimeFormat().resolvedOptions().timeZone}, ${d.toLocaleString("en-US", { weekday: "long", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })})`;
        const res = await fetch("/api/parse", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: q, localTime }), signal: ctrl.signal });
        const data = await res.json();
        if (data.source === "ai") setAi({ text, spec: data.spec });
      } catch {
        // keep the keyword reading
      } finally {
        if (!ctrl.signal.aborted) setReading(false);
      }
    }, 700);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [text, now]);

  const usingAi = ai !== null && ai.text === text;
  const spec = usingAi ? ai!.spec : rules;
  const result = useMemo(() => planJob(spec, offers), [spec, offers]);
  const nothing = !result.cheapest;

  return (
    <div>
      <div className="composer">
        <label htmlFor="job">Describe the job you need to run</label>
        <textarea id="job" value={text} onChange={(e) => setText(e.target.value)} rows={2} spellCheck={false} />
        <div className="chips" aria-label="Examples">
          {EXAMPLES.map((e) => (
            <button key={e} type="button" className="chip" onClick={() => setText(e)}>
              {e}
            </button>
          ))}
        </div>
        {now && <div className="spec" aria-live="polite">
          <span>KLIN read this as <b>{taskLabel[spec.task]}</b> <span className={`tag${usingAi ? " good" : ""}`}>{reading ? "Reading…" : usingAi ? "Read by AI" : "Quick read"}</span></span>
          <span>Model <b>{spec.paramsB}B</b>{spec.quantBits !== 16 && <> in <b>{spec.quantBits}-bit</b></>}</span>
          <span>Needs <b>{Math.ceil(result.memoryNeedGb)} GB</b> of GPU memory</span>
          {spec.task === "inference" ? <span>Serving for <b>{hoursLabel(spec.serveHours)}</b></span> : <span>Deadline <b>{hoursLabel(spec.deadlineHours)}</b> from now</span>}
          <span>Budget <b>{spec.budget != null ? usd(spec.budget) : "none set"}</b></span>
        </div>}
        {now && !full && spec.notes.length > 0 && (
          <p className="small muted" style={{ marginTop: 10 }}>{spec.notes[0]}</p>
        )}
      </div>

      {!now ? (
        <p className="muted" style={{ marginTop: 24 }}>Pricing your job…</p>
      ) : nothing ? (
        <p className="notice" style={{ marginTop: 24 }}>
          No offer can finish this job in {hoursLabel(spec.deadlineHours)}. Give it more time, or <Link href="/open-calls">post it as an open call</Link> and KLIN will watch prices for you.
        </p>
      ) : (
        <>
          <div className="plans">
            <PlanCard label="Cheapest" plan={result.cheapest} note="Lowest total cost that meets your deadline." />
            <PlanCard label="Balanced" plan={result.balanced} pick note="Best mix of cost, speed and host reliability." />
            <PlanCard label={result.secondLabel} plan={result.fastest} note={result.secondLabel === "Fastest" ? "Finishes soonest, whatever the cost." : "Datacenter or highest-uptime host for the price."} />
          </div>
          <p className="small muted" style={{ marginTop: 14 }}>
            Checked {result.considered} offers, {result.withinLimits} fit your deadline and budget. Totals include {Math.round(result.storageGb)} GB of storage and {Math.round(result.egressGb)} GB of download.
            {!full && <> <Link href={`/compose?q=${encodeURIComponent(text)}`}>See every option and the assumptions</Link>.</>}
          </p>
        </>
      )}

      {full && now && (
        <div className="stack" style={{ marginTop: 40 }}>
          {spec.notes.length > 0 && (
            <div className="notice">
              <b>Assumptions KLIN made</b>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                {spec.notes.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          )}
          <h2>Every option that fits in memory</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Provider</th><th>Hardware</th><th>Region</th><th>Price</th><th className="num">Run time</th><th className="num">GPU cost</th><th className="num">Storage and download</th><th className="num">Total</th><th>Rent</th>
                </tr>
              </thead>
              <tbody>
                {result.all.map((p) => (
                  <tr key={p.offer.id}>
                    <td>{providerById(p.offer.providerId).name}</td>
                    <td>{p.offer.gpuCount * p.nodes}x {gpuById(p.offer.gpuId).name}</td>
                    <td>{p.offer.region}</td>
                    <td><span className={`tag${p.offer.priceType === "Live" ? " good" : ""}`}>{p.offer.priceType}</span></td>
                    <td className="num">{hoursLabel(p.hours)}</td>
                    <td className="num">{usd(p.cost.compute)}</td>
                    <td className="num">{usd(p.cost.storage + p.cost.egress)}</td>
                    <td className="num"><b>{usd(p.cost.total)}</b></td>
                    <td>
                      <Link className="small" href={rentHref(p)}>Rent</Link>{" "}
                      {p.fitsDeadline && p.fitsBudget ? <span className="tag good">Yes</span> : !p.fitsDeadline ? <span className="tag bad">Too slow</span> : <span className="tag bad">Over budget</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small muted">
            How the math works: run time comes from the model size, tokens processed and each GPU&apos;s speed at {Math.round(38)}% utilization. Cost is GPU-hours times the hourly rate, plus storage prorated over a 730-hour month, plus download fees. Live prices refresh every 10 minutes. Listed prices are each provider's published rate. Interruption risk is estimated from the host type and, on Vast.ai, the host's published uptime.
          </p>
        </div>
      )}
    </div>
  );
}
