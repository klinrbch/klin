"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gpuById, providerById } from "@/lib/data";
import { rate } from "@/lib/cost";
import type { OpenCall } from "@/lib/db";

export type CallView = OpenCall & { best: { price: number; providerId: string; live: boolean; href: string } | null };
type Opt = { id: string; name: string };

function timeLeft(iso: string, now: number) {
  const ms = Date.parse(iso) - now;
  if (ms <= 0) return "Closed";
  const h = Math.floor(ms / 36e5);
  return h >= 48 ? `${Math.floor(h / 24)} days left` : h >= 1 ? `${h} h left` : "Closing soon";
}

export function OpenCalls({ calls, enabled, gpus }: { calls: CallView[]; enabled: boolean; gpus: Opt[] }) {
  const router = useRouter();
  const [now, setNow] = useState<number | null>(null);
  const [mine, setMine] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ title: "", job: "", gpuId: "h100", gpuCount: "8", maxPrice: "", days: "7" });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setNow(Date.now());
    try {
      setMine(JSON.parse(localStorage.getItem("klin-call-tokens") || "{}"));
    } catch {}
  }, []);

  function keep(next: Record<string, string>) {
    setMine(next);
    localStorage.setItem("klin-call-tokens", JSON.stringify(next));
  }

  const valid = form.title.trim().length >= 6 && Number(form.gpuCount) >= 1;

  async function post(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/open-calls", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: form.title, job: form.job, gpuId: form.gpuId, gpuCount: Math.floor(Number(form.gpuCount)), maxPrice: Number(form.maxPrice) > 0 ? Number(form.maxPrice) : null, days: Number(form.days) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ ok: false, text: data.error || "The call couldn't be posted." });
      } else {
        keep({ ...mine, [data.id]: data.token });
        setForm({ ...form, title: "", job: "", maxPrice: "" });
        setStatus({ ok: true, text: "Open call posted. Only this browser can take it down." });
        router.refresh();
      }
    } catch {
      setStatus({ ok: false, text: "The call couldn't be sent. Check your connection and try again." });
    }
    setBusy(false);
  }

  async function remove(id: string) {
    const res = await fetch("/api/open-calls", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, token: mine[id] }) });
    if (res.ok) {
      const next = { ...mine };
      delete next[id];
      keep(next);
      router.refresh();
    }
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="split">
      <div className="stack" style={{ ["--gap" as string]: "24px" }}>
        <h2>Calls looking for GPUs</h2>
        {calls.length === 0 ? (
          <p className="muted card">{enabled ? "No open calls right now. Post the first one." : "Open calls go live once KLIN's database is connected."}</p>
        ) : (
          <ul className="list card">
            {calls.map((c) => {
              const hit = c.best && c.maxPrice != null && c.best.price <= c.maxPrice;
              return (
                <li key={c.id}>
                  <span>
                    <b>{c.title}</b>
                    <br />
                    <span className="small muted">
                      {c.gpuCount}x {c.gpuId ? gpuById(c.gpuId).name : "any GPU"}
                      {c.maxPrice != null && <>, up to {rate(c.maxPrice)}/GPU-hr</>}
                      {c.job && <>. {c.job}</>}
                    </span>
                    <br />
                    {c.best ? (
                      <span className="small">
                        {hit ? "Match: " : "Cheapest now: "}
                        {rate(c.best.price)} on {providerById(c.best.providerId).name}{!c.best.live && " (listed rate)"}. <Link href={c.best.href}>See it</Link>
                      </span>
                    ) : (
                      <span className="small muted">No offers for this GPU right now.</span>
                    )}
                  </span>
                  <span style={{ textAlign: "right" }}>
                    {hit && <span className="tag good">Price match</span>}
                    {mine[c.id] && <span className="tag hot">Yours</span>}
                    <br />
                    <span className="small muted">{now ? timeLeft(c.closesAt, now) : ""}</span>
                    {mine[c.id] && (
                      <>
                        <br />
                        <button type="button" className="chip" onClick={() => remove(c.id)}>Take down</button>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <form className="card stack" onSubmit={post}>
        <h2 style={{ fontSize: "1.4rem" }}>Post an open call</h2>
        <div>
          <label htmlFor="oc-title">What do you need to run?</label>
          <input id="oc-title" maxLength={90} value={form.title} onChange={set("title")} placeholder="Fine-tune a 70B model on support tickets" />
        </div>
        <div>
          <label htmlFor="oc-job">Details</label>
          <textarea id="oc-job" maxLength={300} rows={2} value={form.job} onChange={set("job")} placeholder="About 120 hours, needs InfiniBand, EU only. Optional." />
        </div>
        <div className="fields">
          <div>
            <label htmlFor="oc-gpu">GPU</label>
            <select id="oc-gpu" value={form.gpuId} onChange={set("gpuId")}>{gpus.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
          </div>
          <div>
            <label htmlFor="oc-count">How many</label>
            <input id="oc-count" type="number" min="1" max="512" value={form.gpuCount} onChange={set("gpuCount")} />
          </div>
        </div>
        <div className="fields">
          <div>
            <label htmlFor="oc-max">Most you&apos;ll pay per GPU-hour, USD</label>
            <input id="oc-max" type="number" min="0" step="0.01" value={form.maxPrice} onChange={set("maxPrice")} placeholder="Optional" />
          </div>
          <div>
            <label htmlFor="oc-days">Keep it open for</label>
            <select id="oc-days" value={form.days} onChange={set("days")}>
              <option value="1">1 day</option>
              <option value="3">3 days</option>
              <option value="7">7 days</option>
              <option value="14">14 days</option>
            </select>
          </div>
        </div>
        <button className="btn" type="submit" disabled={!enabled || !valid || busy}>{busy ? "Posting…" : "Post open call"}</button>
        {status && <p className={`small${status.ok ? "" : " error"}`} role="status">{status.text}</p>}
        <p className="small muted">Open calls are public. Don&apos;t include contact details or anything private.</p>
      </form>
    </div>
  );
}
