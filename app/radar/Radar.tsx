"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { LineChart } from "@/components/LineChart";
import { gpuById, gpus, providerById, type PricePoint } from "@/lib/data";
import { rate } from "@/lib/cost";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export type Now = { low: number; median: number; providerId: string; region: string; href: string; count: number };
type Alert = { gpuId: string; target: number };

export function Radar({ history, now, tracking }: { history: Record<string, PricePoint[]>; now: Record<string, Now>; tracking: boolean }) {
  const [gpuId, setGpuId] = useState(now.h100 ? "h100" : Object.keys(now)[0] ?? "h100");
  const [target, setTarget] = useState("");
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("klin-alerts") || "[]") as Alert[];
      setAlerts(raw.filter((a) => a && typeof a.target === "number" && gpus.some((g) => g.id === a.gpuId)));
    } catch {}
  }, []);

  function store(next: Alert[]) {
    setAlerts(next);
    localStorage.setItem("klin-alerts", JSON.stringify(next));
  }

  const points = history[gpuId] ?? [];
  const cur = now[gpuId];
  const targetNum = Number(target) > 0 ? Number(target) : null;
  const lowest = points.length ? Math.min(...points.map((p) => p.low), cur?.low ?? Infinity) : null;
  const weekAgo = points.length >= 8 ? points[points.length - 8].median : null;
  const change = weekAgo && cur ? ((cur.median - weekAgo) / weekAgo) * 100 : null;

  let bestDay: { day: string; saving: number } | null = null;
  if (points.length >= 14) {
    const byDay = WEEKDAYS.map((_, d) => {
      const v = points.filter((p) => new Date(p.date + "T00:00:00Z").getUTCDay() === d).map((p) => p.median);
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : Infinity;
    });
    const i = byDay.indexOf(Math.min(...byDay));
    const finite = byDay.filter(Number.isFinite);
    const avg = finite.reduce((a, b) => a + b, 0) / finite.length;
    bestDay = { day: WEEKDAYS[i], saving: ((avg - byDay[i]) / avg) * 100 };
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!targetNum) return;
    store([...alerts.filter((a) => a.gpuId !== gpuId), { gpuId, target: targetNum }]);
    setSaved(`Alert saved for ${gpuById(gpuId).name} at ${rate(targetNum)}.`);
    setTarget("");
  }

  return (
    <div className="stack" style={{ ["--gap" as string]: "28px" }}>
      <div style={{ maxWidth: 280 }}>
        <label htmlFor="r-gpu">GPU</label>
        <select id="r-gpu" value={gpuId} onChange={(e) => setGpuId(e.target.value)}>
          {gpus.filter((g) => now[g.id]).map((g) => <option key={g.id} value={g.id}>{g.name}, {g.vramGb} GB</option>)}
        </select>
      </div>

      {cur ? (
        <div className="stats">
          <div className="stat"><b>{rate(cur.low)}</b><span>Cheapest now on {providerById(cur.providerId).name}</span></div>
          <div className="stat"><b>{rate(cur.median)}</b><span>Median of {cur.count} live offers</span></div>
          <div className="stat"><b>{lowest != null ? rate(lowest) : "n/a"}</b><span>Lowest since tracking began</span></div>
          <div className="stat">
            {bestDay ? <><b>{bestDay.day}</b><span>Cheapest day, {bestDay.saving.toFixed(0)}% under average</span></>
              : <><b>{change != null ? `${change > 0 ? "+" : ""}${change.toFixed(1)}%` : "n/a"}</b><span>Change in 7 days</span></>}
          </div>
        </div>
      ) : (
        <p className="notice">No live offers for this GPU right now.</p>
      )}

      <div className="card">
        {points.length >= 2 ? (
          <LineChart points={points} target={targetNum} />
        ) : (
          <p className="muted">
            {tracking
              ? "KLIN started recording prices for this GPU recently. The chart appears after the second day of data."
              : "Price history starts recording once the database is connected. Live prices above are current."}
          </p>
        )}
      </div>

      <div className="split">
        <form className="card stack" onSubmit={save}>
          <h2 style={{ fontSize: "1.4rem" }}>Set a price alert</h2>
          <div>
            <label htmlFor="r-target">Tell me when {gpuById(gpuId).name} costs less than, per GPU-hour</label>
            <input id="r-target" type="number" step="0.01" min="0" placeholder={cur ? (cur.low * 0.9).toFixed(2) : ""} value={target} onChange={(e) => setTarget(e.target.value)} />
          </div>
          <button className="btn" type="submit" disabled={!targetNum}>Save alert</button>
          {saved && <p className="small" role="status">{saved}</p>}
          <p className="small muted">Alerts live in this browser. Each time you open KLIN, they are checked against live prices and any that hit are marked below.</p>
        </form>
        <div className="card">
          <h2 style={{ fontSize: "1.4rem" }}>Your alerts</h2>
          {alerts.length === 0 ? (
            <p className="muted" style={{ marginTop: 10 }}>No alerts yet. Pick a GPU and a target price to add one.</p>
          ) : (
            <ul className="list">
              {alerts.map((a) => {
                const n = now[a.gpuId];
                const hit = n && n.low <= a.target;
                return (
                  <li key={a.gpuId}>
                    <span>
                      {gpuById(a.gpuId).name} under <b>{rate(a.target)}</b>
                      <br />
                      {hit ? (
                        <span className="small">Hit: {rate(n.low)} on {providerById(n.providerId).name}. <Link href={n.href}>Rent it</Link></span>
                      ) : (
                        <span className="small muted">{n ? `Cheapest now ${rate(n.low)}` : "No live offers now"}</span>
                      )}
                    </span>
                    <span style={{ textAlign: "right" }}>
                      {hit && <span className="tag good">Price hit</span>}{" "}
                      <button className="chip" type="button" onClick={() => store(alerts.filter((x) => x.gpuId !== a.gpuId))}>Delete alert</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
