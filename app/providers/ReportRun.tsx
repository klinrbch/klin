"use client";
import { useEffect, useState } from "react";

type Opt = { id: string; name: string };

export function ReportRun({ enabled, providers, gpus }: { enabled: boolean; providers: Opt[]; gpus: Opt[] }) {
  const [f, setF] = useState({ providerId: providers[0].id, gpuId: "h100", hours: "", estimated: "", actual: "", interrupted: "no", startMinutes: "" });
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // /providers#report-vast preselects that provider.
  useEffect(() => {
    const m = location.hash.match(/^#report-([a-z]+)$/);
    if (m && providers.some((p) => p.id === m[1])) {
      setF((x) => ({ ...x, providerId: m[1] }));
      document.getElementById("report")?.scrollIntoView();
    }
  }, [providers]);

  const valid = Number(f.hours) > 0 && Number(f.estimated) > 0 && Number(f.actual) >= 0 && f.actual !== "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...f, hours: Number(f.hours), estimated: Number(f.estimated), actual: Number(f.actual), interrupted: f.interrupted === "yes", startMinutes: f.startMinutes ? Number(f.startMinutes) : null }),
      });
      const data = await res.json();
      setStatus(res.ok ? { ok: true, text: "Thanks. Your report counts toward this provider's score from the next refresh." } : { ok: false, text: data.error || "The report couldn't be saved. Try again in a minute." });
      if (res.ok) setF({ ...f, hours: "", estimated: "", actual: "", startMinutes: "" });
    } catch {
      setStatus({ ok: false, text: "The report couldn't be sent. Check your connection and try again." });
    }
    setBusy(false);
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <form className="card stack" onSubmit={submit} style={{ maxWidth: 760 }}>
      <h2 style={{ fontSize: "1.4rem" }}>Report a run</h2>
      <p className="small muted">Rented through KLIN? Tell everyone how it went. Reports are anonymous.</p>
      <div className="fields">
        <div>
          <label htmlFor="rr-p">Provider</label>
          <select id="rr-p" value={f.providerId} onChange={set("providerId")}>{providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        </div>
        <div>
          <label htmlFor="rr-g">GPU</label>
          <select id="rr-g" value={f.gpuId} onChange={set("gpuId")}>{gpus.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
        </div>
        <div>
          <label htmlFor="rr-h">Hours it ran</label>
          <input id="rr-h" type="number" min="0.1" step="0.1" value={f.hours} onChange={set("hours")} />
        </div>
      </div>
      <div className="fields">
        <div>
          <label htmlFor="rr-e">KLIN&apos;s estimate, USD</label>
          <input id="rr-e" type="number" min="0.01" step="0.01" value={f.estimated} onChange={set("estimated")} />
        </div>
        <div>
          <label htmlFor="rr-a">What you paid, USD</label>
          <input id="rr-a" type="number" min="0" step="0.01" value={f.actual} onChange={set("actual")} />
        </div>
        <div>
          <label htmlFor="rr-i">Was it interrupted?</label>
          <select id="rr-i" value={f.interrupted} onChange={set("interrupted")}><option value="no">No</option><option value="yes">Yes</option></select>
        </div>
        <div>
          <label htmlFor="rr-s">Minutes to start</label>
          <input id="rr-s" type="number" min="0" step="1" value={f.startMinutes} onChange={set("startMinutes")} placeholder="Optional" />
        </div>
      </div>
      <button className="btn" type="submit" disabled={!enabled || !valid || busy}>{busy ? "Sending…" : "Send report"}</button>
      {!enabled && <p className="small muted">Reports open once KLIN&apos;s database is connected.</p>}
      {status && <p className={`small${status.ok ? "" : " error"}`} role="status">{status.text}</p>}
    </form>
  );
}
