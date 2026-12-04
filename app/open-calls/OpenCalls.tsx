"use client";
import { useEffect, useState } from "react";
import { openCalls } from "@/lib/data";

type Sealed = { id: string; title: string; gpus: string; hours: number; closes: string; commitment: string; ciphertext: string };

const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");

// Encrypts the budget with AES-256-GCM and makes a salted SHA-256 commitment.
// The key stays in this browser. At reveal time the key and salt prove the budget was never changed.
async function seal(budget: string) {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const data = new TextEncoder().encode(budget);
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data);
  const commitment = await crypto.subtle.digest("SHA-256", new Uint8Array([...salt, ...data]));
  const rawKey = await crypto.subtle.exportKey("raw", key);
  return { ciphertext: hex(ciphertext), commitment: hex(commitment), secret: { key: hex(rawKey), iv: hex(iv.buffer), salt: hex(salt.buffer) } };
}

function timeLeft(iso: string, now: number) {
  const ms = Date.parse(iso) - now;
  if (ms <= 0) return "Closed";
  const h = Math.floor(ms / 36e5);
  return h >= 48 ? `${Math.floor(h / 24)} days left` : `${h} h left`;
}

export function OpenCalls() {
  const [now, setNow] = useState<number | null>(null);
  const [mine, setMine] = useState<Sealed[]>([]);
  const [form, setForm] = useState({ title: "", gpus: "", hours: "", budget: "", days: "3" });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    setNow(Date.now());
    try {
      setMine(JSON.parse(localStorage.getItem("kiln-calls") || "[]"));
    } catch {}
  }, []);

  const valid = form.title.trim() && form.gpus.trim() && Number(form.hours) > 0 && Number(form.budget) > 0;

  async function post(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    const sealed = await seal(form.budget);
    const call: Sealed = {
      id: `oc-${Math.floor(1100 + Math.random() * 800)}`,
      title: form.title.trim(),
      gpus: form.gpus.trim(),
      hours: Number(form.hours),
      closes: new Date(Date.now() + Number(form.days) * 864e5).toISOString(),
      commitment: sealed.commitment,
      ciphertext: sealed.ciphertext,
    };
    const next = [call, ...mine];
    setMine(next);
    localStorage.setItem("kiln-calls", JSON.stringify(next));
    localStorage.setItem(`kiln-secret-${call.id}`, JSON.stringify(sealed.secret));
    setForm({ title: "", gpus: "", hours: "", budget: "", days: "3" });
    setStatus(`Open call posted. Your budget is sealed, and its key is saved in this browser only.`);
    setBusy(false);
  }

  return (
    <div className="split">
      <div className="stack" style={{ ["--gap" as string]: "24px" }}>
        <h2>Calls taking bids</h2>
        <ul className="list card">
          {[...mine, ...openCalls].map((c) => (
            <li key={c.id}>
              <span>
                <b>{c.title}</b>
                <br />
                <span className="small muted">{c.gpus}, about {c.hours} hours</span>
                {"commitment" in c && (
                  <>
                    <br />
                    <span className="small muted">Budget commitment {String(c.commitment).slice(0, 16)}…</span>
                  </>
                )}
              </span>
              <span style={{ textAlign: "right" }}>
                {"commitment" in c ? <span className="tag hot">Yours</span> : <span className="tag">{c.bids} sealed bids</span>}
                <br />
                <span className="small muted">{now ? timeLeft(c.closes, now) : ""}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <form className="card stack" onSubmit={post}>
        <h2 style={{ fontSize: "1.4rem" }}>Post an open call</h2>
        <div>
          <label htmlFor="oc-title">What do you need to run?</label>
          <input id="oc-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Fine-tune a 70B model on support tickets" />
        </div>
        <div>
          <label htmlFor="oc-gpus">Hardware</label>
          <input id="oc-gpus" value={form.gpus} onChange={(e) => setForm({ ...form, gpus: e.target.value })} placeholder="8x H100, or anything with 640 GB of memory" />
        </div>
        <div className="fields">
          <div>
            <label htmlFor="oc-hours">Hours of compute</label>
            <input id="oc-hours" type="number" min="1" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} />
          </div>
          <div>
            <label htmlFor="oc-days">Takes bids for</label>
            <select id="oc-days" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })}>
              <option value="1">1 day</option>
              <option value="3">3 days</option>
              <option value="7">7 days</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="oc-budget">Maximum budget, in USD</label>
          <input id="oc-budget" type="number" min="1" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
          <p className="small muted" style={{ marginTop: 6 }}>Encrypted in your browser with AES-256. Only a fingerprint of it is posted.</p>
        </div>
        <button className="btn" type="submit" disabled={!valid || busy}>{busy ? "Sealing your budget…" : "Post open call"}</button>
        {status && <p className="small" role="status">{status}</p>}
        <p className="small muted">In this staging build, calls are saved in your browser and suppliers are simulated.</p>
      </form>
    </div>
  );
}
