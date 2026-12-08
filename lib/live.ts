import "server-only";
import { cache } from "react";
import { after } from "next/server";
import { listedChecked, listedPrices, type Offer } from "./data";
import { recordSnapshot } from "./db";

// Prices are fetched on the server and cached for this long.
export const REFRESH_SECONDS = 600;

export type Source = { providerId: string; mode: "live" | "listed"; ok: boolean; count: number; checkedAt: string; error?: string };
export type Market = { offers: Offer[]; sources: Source[]; updatedAt: string };

const round = (n: number, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

async function getJson(url: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: { accept: "application/json", "user-agent": "KLIN price index", ...(init?.headers || {}) },
    next: { revalidate: REFRESH_SECONDS },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res.json();
}

// ---------- Vast.ai: public offer search, one query per GPU model ----------
const VAST: { name: string; gpuId: string; minRamMb?: number }[] = [
  { name: "B200", gpuId: "b200" },
  { name: "H200", gpuId: "h200" },
  { name: "H200 NVL", gpuId: "h200" },
  { name: "H100 SXM", gpuId: "h100" },
  { name: "H100 PCIE", gpuId: "h100" },
  { name: "H100 NVL", gpuId: "h100" },
  { name: "RTX PRO 6000 WS", gpuId: "rtxpro6000" },
  { name: "RTX PRO 6000 S", gpuId: "rtxpro6000" },
  { name: "A100 SXM4", gpuId: "a100", minRamMb: 70000 },
  { name: "A100 PCIE", gpuId: "a100", minRamMb: 70000 },
  { name: "L40S", gpuId: "l40s" },
  { name: "RTX A6000", gpuId: "a6000" },
  { name: "RTX 5090", gpuId: "rtx5090" },
  { name: "RTX 4090", gpuId: "rtx4090" },
  { name: "L4", gpuId: "l4" },
];

type VastOffer = {
  id: number; gpu_name: string; num_gpus: number; gpu_ram: number; dph_total: number;
  geolocation?: string; reliability2?: number; storage_cost?: number; inet_up_cost?: number;
};

async function vast(now: string): Promise<Offer[]> {
  const lists = await Promise.all(
    VAST.map(async (v) => {
      const q: Record<string, unknown> = {
        rentable: { eq: true }, verified: { eq: true }, rented: { eq: false },
        gpu_name: { eq: v.name }, order: [["dph_total", "asc"]], type: "on-demand", limit: 40,
      };
      if (v.minRamMb) q.gpu_ram = { gte: v.minRamMb };
      try {
        const data = await getJson(`https://console.vast.ai/api/v0/bundles/?q=${encodeURIComponent(JSON.stringify(q))}`);
        return ((data.offers || []) as VastOffer[]).map((o) => ({ o, gpuId: v.gpuId }));
      } catch {
        return [];
      }
    }),
  );
  const out: Offer[] = [];
  const byGpu = new Map<string, { o: VastOffer; gpuId: string }[]>();
  for (const x of lists.flat()) byGpu.set(x.gpuId, [...(byGpu.get(x.gpuId) || []), x]);
  for (const [gpuId, list] of byGpu) {
    const sorted = list.filter((x) => x.o.num_gpus > 0 && x.o.dph_total > 0).sort((a, b) => a.o.dph_total / a.o.num_gpus - b.o.dph_total / b.o.num_gpus);
    // Keep the cheapest few single machines plus the cheapest multi-GPU machines.
    const keep = [...sorted.slice(0, 4), ...sorted.filter((x) => x.o.num_gpus >= 4).slice(0, 3)];
    for (const { o } of new Set(keep)) {
      out.push({
        id: `vast-${o.id}`,
        providerId: "vast",
        gpuId,
        gpuCount: o.num_gpus,
        pricePerGpuHour: round(o.dph_total / o.num_gpus),
        region: o.geolocation || "Unknown",
        priceType: "Live",
        tier: "Community",
        available: 1,
        hostReliability: typeof o.reliability2 === "number" ? o.reliability2 : null,
        storagePerGbMonth: round(o.storage_cost ?? 0.15),
        egressPerGb: round(o.inet_up_cost ?? 0.01),
        checkedAt: now,
      });
    }
  }
  if (!out.length) throw new Error("Vast.ai returned no offers");
  return out;
}

// ---------- Runpod: public GPU type list with secure and community prices ----------
const RUNPOD: Record<string, string> = {
  "NVIDIA B200": "b200",
  "NVIDIA H200": "h200",
  "NVIDIA H100 80GB HBM3": "h100",
  "NVIDIA H100 PCIe": "h100",
  "NVIDIA H100 NVL": "h100",
  "AMD Instinct MI300X OAM": "mi300x",
  "NVIDIA RTX PRO 6000 Blackwell Server Edition": "rtxpro6000",
  "NVIDIA A100-SXM4-80GB": "a100",
  "NVIDIA A100 80GB PCIe": "a100",
  "NVIDIA L40S": "l40s",
  "NVIDIA RTX A6000": "a6000",
  "NVIDIA GeForce RTX 5090": "rtx5090",
  "NVIDIA GeForce RTX 4090": "rtx4090",
  "NVIDIA L4": "l4",
};
const STOCK: Record<string, number> = { High: 8, Medium: 4, Low: 2 };

type RunpodGpu = {
  id: string; secureCloud: boolean; communityCloud: boolean; securePrice: number; communityPrice: number;
  lowestPrice?: { stockStatus: string | null } | null;
};

async function runpod(now: string): Promise<Offer[]> {
  const data = await getJson("https://api.runpod.io/graphql", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: "{ gpuTypes { id secureCloud communityCloud securePrice communityPrice lowestPrice(input:{gpuCount:1}) { stockStatus } } }" }),
  });
  const out: Offer[] = [];
  for (const g of (data?.data?.gpuTypes || []) as RunpodGpu[]) {
    const gpuId = RUNPOD[g.id];
    if (!gpuId) continue;
    const stock = g.lowestPrice?.stockStatus ? STOCK[g.lowestPrice.stockStatus] ?? null : null;
    const slug = g.id.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const tiers: [boolean, number, "Datacenter" | "Community", string][] = [
      [g.secureCloud, g.securePrice, "Datacenter", "Secure cloud"],
      [g.communityCloud, g.communityPrice, "Community", "Community cloud"],
    ];
    for (const [on, price, tier, region] of tiers) {
      if (!on || !(price > 0)) continue;
      for (const count of [1, 8]) {
        out.push({
          id: `runpod-${slug}-${tier === "Datacenter" ? "secure" : "community"}-${count}x`,
          providerId: "runpod",
          gpuId,
          gpuCount: count,
          pricePerGpuHour: round(price),
          region,
          priceType: "Live",
          tier,
          available: stock,
          hostReliability: null,
          storagePerGbMonth: 0.1,
          egressPerGb: 0,
          checkedAt: now,
        });
      }
    }
  }
  if (!out.length) throw new Error("Runpod returned no GPU types");
  return out;
}

// ---------- Akash: network-wide GPU prices and availability ----------
type AkashModel = {
  model: string; ram: string; interface: string;
  availability: { total: number; available: number };
  price: { med: number; min: number } | null;
};

function akashGpu(m: AkashModel) {
  const ram = parseInt(m.ram, 10);
  if (m.model === "h100") return "h100";
  if (m.model === "h200") return "h200";
  if (m.model === "b200") return "b200";
  if (m.model === "a100" && ram >= 80) return "a100";
  if (m.model === "l40s") return "l40s";
  if (m.model === "a6000") return "a6000";
  if (m.model === "rtx4090") return "rtx4090";
  if (m.model === "rtx5090") return "rtx5090";
  if (m.model === "pro6000se" || m.model === "pro6000we") return "rtxpro6000";
  if (m.model === "mi300x") return "mi300x";
  return null;
}

async function akash(now: string): Promise<Offer[]> {
  const data = await getJson("https://console-api.akash.network/v1/gpu-prices");
  const out: Offer[] = [];
  for (const m of (data.models || []) as AkashModel[]) {
    const gpuId = akashGpu(m);
    if (!gpuId || !m.price || !(m.price.med > 0)) continue;
    out.push({
      id: `akash-${m.model}-${m.ram}-${m.interface}`.toLowerCase(),
      providerId: "akash",
      gpuId,
      gpuCount: 1,
      pricePerGpuHour: round(m.price.med),
      region: "Global",
      priceType: "Live",
      tier: "Community",
      available: m.availability?.available ?? null,
      hostReliability: null,
      storagePerGbMonth: 0.1,
      egressPerGb: 0,
      checkedAt: now,
    });
  }
  if (!out.length) throw new Error("Akash returned no priced GPUs");
  return out;
}

function listed(): Offer[] {
  return listedPrices.flatMap((l) =>
    l.counts.map((count) => ({
      id: `${l.providerId}-${l.gpuId}-${count}x`,
      providerId: l.providerId,
      gpuId: l.gpuId,
      gpuCount: count,
      pricePerGpuHour: l.price,
      region: l.region,
      priceType: "Listed" as const,
      tier: "Datacenter" as const,
      available: null,
      hostReliability: null,
      storagePerGbMonth: 0.1,
      egressPerGb: 0,
      checkedAt: `${listedChecked[l.providerId]}T00:00:00Z`,
    })),
  );
}

async function load(): Promise<Market> {
  const now = new Date().toISOString();
  const feeds: [string, (n: string) => Promise<Offer[]>][] = [["vast", vast], ["runpod", runpod], ["akash", akash]];
  const results = await Promise.allSettled(feeds.map(([, f]) => f(now)));
  const offers: Offer[] = [];
  const sources: Source[] = [];
  results.forEach((r, i) => {
    const providerId = feeds[i][0];
    if (r.status === "fulfilled") {
      offers.push(...r.value);
      sources.push({ providerId, mode: "live", ok: true, count: r.value.length, checkedAt: now });
    } else {
      sources.push({ providerId, mode: "live", ok: false, count: 0, checkedAt: now, error: String(r.reason?.message || r.reason).slice(0, 160) });
    }
  });
  const l = listed();
  offers.push(...l);
  for (const id of new Set(l.map((o) => o.providerId))) {
    sources.push({ providerId: id, mode: "listed", ok: true, count: l.filter((o) => o.providerId === id).length, checkedAt: `${listedChecked[id]}T00:00:00Z` });
  }
  return { offers, sources, updatedAt: now };
}

// Each server instance keeps the last load for REFRESH_SECONDS, so busy pages don't hammer the feeds.
let memo: { at: number; p: Promise<Market> } | null = null;

function loadShared() {
  if (memo && Date.now() - memo.at < REFRESH_SECONDS * 1000) return memo.p;
  const p = load();
  memo = { at: Date.now(), p };
  p.catch(() => (memo = null));
  return p;
}

// One market load per request, shared by every component that asks for it.
export const getMarket = cache(async (): Promise<Market> => {
  const fresh = !memo || Date.now() - memo.at >= REFRESH_SECONDS * 1000;
  const m = await loadShared();
  if (!fresh) return m;
  try {
    after(() => recordSnapshot(m.offers).catch(() => {}));
  } catch {
    // after() is unavailable outside a request, for example at build time.
  }
  return m;
});
