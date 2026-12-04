"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { gpuById, gpus, providerById, providers, type Offer } from "@/lib/data";
import { rate } from "@/lib/cost";

type SortKey = "price" | "vram" | "available";

export function MarketTable({ offers }: { offers: Offer[] }) {
  const [gpu, setGpu] = useState("all");
  const [provider, setProvider] = useState("all");
  const [priceType, setPriceType] = useState("all");
  const [minVram, setMinVram] = useState(0);
  const [sort, setSort] = useState<SortKey>("price");

  const rows = useMemo(() => {
    const list = offers.filter(
      (o) =>
        (gpu === "all" || o.gpuId === gpu) &&
        (provider === "all" || o.providerId === provider) &&
        (priceType === "all" || o.priceType === priceType) &&
        gpuById(o.gpuId).vramGb >= minVram,
    );
    const key = (o: Offer) =>
      sort === "price" ? o.pricePerGpuHour : sort === "vram" ? -gpuById(o.gpuId).vramGb : -(o.available ?? 0);
    return list.sort((a, b) => key(a) - key(b));
  }, [offers, gpu, provider, priceType, minVram, sort]);

  const sortButton = (k: SortKey, label: string) => (
    <button type="button" onClick={() => setSort(k)} aria-pressed={sort === k}>
      {label}{sort === k ? " ↓" : ""}
    </button>
  );

  return (
    <div className="stack" style={{ ["--gap" as string]: "20px" }}>
      <div className="fields">
        <div>
          <label htmlFor="f-gpu">GPU</label>
          <select id="f-gpu" value={gpu} onChange={(e) => setGpu(e.target.value)}>
            <option value="all">All GPUs</option>
            {gpus.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-provider">Provider</label>
          <select id="f-provider" value={provider} onChange={(e) => setProvider(e.target.value)}>
            <option value="all">All providers</option>
            {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-type">Price type</label>
          <select id="f-type" value={priceType} onChange={(e) => setPriceType(e.target.value)}>
            <option value="all">Live and listed</option>
            <option value="Live">Live only</option>
            <option value="Listed">Listed only</option>
          </select>
        </div>
        <div>
          <label htmlFor="f-vram">Memory per GPU</label>
          <select id="f-vram" value={minVram} onChange={(e) => setMinVram(Number(e.target.value))}>
            <option value={0}>Any</option>
            <option value={24}>24 GB or more</option>
            <option value={48}>48 GB or more</option>
            <option value={80}>80 GB or more</option>
            <option value={141}>141 GB or more</option>
          </select>
        </div>
      </div>
      <p className="small muted" aria-live="polite">{rows.length} offers</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>GPU</th>
              <th className="num">{sortButton("vram", "Memory")}</th>
              <th>Provider</th>
              <th>Region</th>
              <th className="num">{sortButton("price", "Per GPU-hour")}</th>
              <th className="num">Per node-hour</th>
              <th className="num">{sortButton("available", "Free now")}</th>
              <th>Host</th>
              <th>Price type</th>
              <th><span className="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => {
              const g = gpuById(o.gpuId), p = providerById(o.providerId);
              return (
                <tr key={o.id}>
                  <td><b>{o.gpuCount}x {g.name}</b></td>
                  <td className="num">{g.vramGb} GB</td>
                  <td>{p.name}</td>
                  <td>{o.region}</td>
                  <td className="num"><b>{rate(o.pricePerGpuHour)}</b></td>
                  <td className="num">{rate(o.pricePerGpuHour * o.gpuCount)}</td>
                  <td className="num">{o.available ?? <span className="muted">n/a</span>}</td>
                  <td>{o.tier}{o.hostReliability != null && <span className="small muted"><br />{(o.hostReliability * 100).toFixed(1)}% uptime</span>}</td>
                  <td><span className={`tag${o.priceType === "Live" ? " good" : ""}`}>{o.priceType}</span></td>
                  <td><Link className="btn wallet-btn" href={`/rent?offer=${encodeURIComponent(o.id)}&gpu=${o.gpuId}&count=${o.gpuCount}&nodes=1&hours=8`}>Rent</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
