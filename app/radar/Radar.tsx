"use client";
import { useEffect, useMemo, useState } from "react";
import { LineChart } from "@/components/LineChart";
import { gpuById, gpus, priceHistory } from "@/lib/data";
import { rate } from "@/lib/cost";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type Alert = { gpuId: string; target: number; email: string };

export function Radar() {
  const [gpuId, setGpuId] = useState("h100");
  const [target, setTarget] = useState("");
  const [email, setEmail] = useState("");
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    try {
      setAlerts(JSON.parse(localStorage.getItem("kiln-alerts") || "[]"));
    } catch {}
  }, []);

  const points = useMemo(() => priceHistory(gpuId), [gpuId]);
  const last = points[points.length - 1];
  const low60 = Math.min(...points.map((p) => p.low));
  const monthAgo = points[points.length - 31].median;
  const change = ((last.median - monthAgo) / monthAgo) * 100;

  const byDay = WEEKDAYS.map((_, d) => {
    const v = points.filter((p) => new Date(p.date + "T00:00:00Z").getUTCDay() === d).map((p) => p.median);
    return v.reduce((a, b) => a + b, 0) / v.length;
  });
  const bestDay = byDay.indexOf(Math.min(...byDay));
  const avg = byDay.reduce((a, b) => a + b, 0) / 7;
  const saving = ((avg - byDay[bestDay]) / avg) * 100;

  const targetNum = Number(target) > 0 ? Number(target) : null;

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!targetNum || !email.includes("@")) return;
    const next = [...alerts, { gpuId, target: targetNum, email }];
    setAlerts(next);
    localStorage.setItem("kiln-alerts", JSON.stringify(next));
    setSaved(`Alert saved. We will email ${email} when ${gpuById(gpuId).name} drops below ${rate(targetNum)}.`);
    setTarget("");
  }

  function remove(i: number) {
    const next = alerts.filter((_, j) => j !== i);
    setAlerts(next);
    localStorage.setItem("kiln-alerts", JSON.stringify(next));
  }

  return (
    <div className="stack" style={{ ["--gap" as string]: "28px" }}>
      <div style={{ maxWidth: 280 }}>
        <label htmlFor="r-gpu">GPU</label>
        <select id="r-gpu" value={gpuId} onChange={(e) => setGpuId(e.target.value)}>
          {gpus.map((g) => <option key={g.id} value={g.id}>{g.name}, {g.vramGb} GB</option>)}
        </select>
      </div>

      <div className="stats">
        <div className="stat"><b>{rate(last.median)}</b><span>Median today, per GPU-hour</span></div>
        <div className="stat"><b>{rate(low60)}</b><span>Lowest offer in 60 days</span></div>
        <div className="stat"><b>{change > 0 ? "+" : ""}{change.toFixed(1)}%</b><span>Change in 30 days</span></div>
        <div className="stat"><b>{WEEKDAYS[bestDay]}</b><span>Cheapest day, {saving.toFixed(0)}% under the weekly average</span></div>
      </div>

      <div className="card">
        <LineChart points={points} target={targetNum} />
      </div>

      <div className="split">
        <form className="card stack" onSubmit={save}>
          <h2 style={{ fontSize: "1.4rem" }}>Set a price alert</h2>
          <div className="fields">
            <div>
              <label htmlFor="r-target">Target price per GPU-hour</label>
              <input id="r-target" type="number" step="0.01" min="0" placeholder={(last.median * 0.9).toFixed(2)} value={target} onChange={(e) => setTarget(e.target.value)} />
            </div>
            <div>
              <label htmlFor="r-email">Email</label>
              <input id="r-email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
          <button className="btn" type="submit" disabled={!targetNum || !email.includes("@")}>Save alert</button>
          {saved && <p className="small" role="status">{saved}</p>}
          <p className="small muted">In this staging build, alerts are saved in your browser only. Email delivery comes in a later step.</p>
        </form>
        <div className="card">
          <h2 style={{ fontSize: "1.4rem" }}>Your alerts</h2>
          {alerts.length === 0 ? (
            <p className="muted" style={{ marginTop: 10 }}>No alerts yet. Pick a GPU and a target price to get one.</p>
          ) : (
            <ul className="list">
              {alerts.map((a, i) => (
                <li key={i}>
                  <span>{gpuById(a.gpuId).name} below <b>{rate(a.target)}</b><br /><span className="small muted">{a.email}</span></span>
                  <button className="chip" type="button" onClick={() => remove(i)}>Delete alert</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
