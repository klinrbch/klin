// Sample data for the staging build. Step 2 replaces this with live provider feeds.

export type Provider = {
  id: string;
  name: string;
  url: string;
  deployUrl: string; // where a user starts a GPU on the provider's own site
  kind: "Marketplace" | "Cloud" | "Decentralized";
  runsLogged: number;
  interruptionRate: number; // share of logged runs that were interrupted
  estimateAccuracy: number; // actual cost / KLIN estimate, 1 = exact
  medianStartMinutes: number;
};

export type Gpu = {
  id: string;
  name: string;
  vramGb: number;
  tflops: number; // dense BF16/FP16 throughput, used for time estimates
  family: string;
};

export type Offer = {
  id: string;
  providerId: string;
  gpuId: string;
  gpuCount: number;
  pricePerGpuHour: number;
  region: string;
  priceType: "Confirmed" | "Catalog";
  available: number; // nodes available right now
  storagePerGbMonth: number;
  egressPerGb: number;
};

export const providers: Provider[] = [
  { id: "vast", name: "Vast.ai", url: "https://vast.ai", deployUrl: "https://cloud.vast.ai/create/", kind: "Marketplace", runsLogged: 412, interruptionRate: 0.071, estimateAccuracy: 1.06, medianStartMinutes: 4 },
  { id: "runpod", name: "Runpod", url: "https://www.runpod.io", deployUrl: "https://console.runpod.io/deploy", kind: "Cloud", runsLogged: 538, interruptionRate: 0.024, estimateAccuracy: 1.02, medianStartMinutes: 2 },
  { id: "lambda", name: "Lambda", url: "https://lambda.ai", deployUrl: "https://lambda.ai", kind: "Cloud", runsLogged: 301, interruptionRate: 0.009, estimateAccuracy: 1.01, medianStartMinutes: 6 },
  { id: "crusoe", name: "Crusoe", url: "https://crusoe.ai", deployUrl: "https://crusoe.ai", kind: "Cloud", runsLogged: 122, interruptionRate: 0.012, estimateAccuracy: 1.03, medianStartMinutes: 9 },
  { id: "akash", name: "Akash Network", url: "https://akash.network", deployUrl: "https://console.akash.network", kind: "Decentralized", runsLogged: 97, interruptionRate: 0.088, estimateAccuracy: 1.09, medianStartMinutes: 7 },
  { id: "cudo", name: "CUDO Compute", url: "https://www.cudocompute.com", deployUrl: "https://www.cudocompute.com", kind: "Cloud", runsLogged: 41, interruptionRate: 0.031, estimateAccuracy: 1.04, medianStartMinutes: 8 },
  { id: "vultr", name: "Vultr", url: "https://www.vultr.com", deployUrl: "https://www.vultr.com", kind: "Cloud", runsLogged: 88, interruptionRate: 0.015, estimateAccuracy: 1.02, medianStartMinutes: 5 },
  { id: "scaleway", name: "Scaleway", url: "https://www.scaleway.com", deployUrl: "https://www.scaleway.com", kind: "Cloud", runsLogged: 64, interruptionRate: 0.018, estimateAccuracy: 1.03, medianStartMinutes: 6 },
];

export const gpus: Gpu[] = [
  { id: "b200", name: "B200", vramGb: 192, tflops: 2250, family: "Blackwell" },
  { id: "h200", name: "H200", vramGb: 141, tflops: 989, family: "Hopper" },
  { id: "h100", name: "H100 SXM", vramGb: 80, tflops: 989, family: "Hopper" },
  { id: "mi300x", name: "MI300X", vramGb: 192, tflops: 1307, family: "CDNA 3" },
  { id: "a100", name: "A100 80GB", vramGb: 80, tflops: 312, family: "Ampere" },
  { id: "l40s", name: "L40S", vramGb: 48, tflops: 362, family: "Ada" },
  { id: "a6000", name: "RTX A6000", vramGb: 48, tflops: 155, family: "Ampere" },
  { id: "rtx4090", name: "RTX 4090", vramGb: 24, tflops: 165, family: "Ada" },
  { id: "l4", name: "L4", vramGb: 24, tflops: 121, family: "Ada" },
];

// Base hourly price per GPU, used to generate offers and history.
const basePrice: Record<string, number> = {
  b200: 5.2, h200: 3.6, h100: 2.35, mi300x: 2.6, a100: 1.29, l40s: 0.89, a6000: 0.49, rtx4090: 0.36, l4: 0.42,
};

// Which provider lists which GPUs, and its price factor against the base.
const catalog: Record<string, { gpus: string[]; factor: number; regions: string[]; confirmed: boolean }> = {
  vast: { gpus: ["h100", "a100", "l40s", "a6000", "rtx4090", "l4", "h200"], factor: 0.86, regions: ["US-TX", "EU-NL", "AS-SG"], confirmed: true },
  runpod: { gpus: ["h100", "h200", "a100", "l40s", "a6000", "rtx4090", "mi300x", "b200"], factor: 1.0, regions: ["US-OR", "EU-RO", "CA-QC"], confirmed: true },
  lambda: { gpus: ["b200", "h200", "h100", "a100", "a6000"], factor: 1.08, regions: ["US-TX", "US-UT"], confirmed: false },
  crusoe: { gpus: ["b200", "h200", "h100", "a100", "l40s", "mi300x"], factor: 1.1, regions: ["US-CO", "EU-IS"], confirmed: false },
  akash: { gpus: ["h100", "a100", "rtx4090", "a6000"], factor: 0.82, regions: ["Global"], confirmed: true },
  cudo: { gpus: ["h100", "a100"], factor: 1.04, regions: ["EU-NO"], confirmed: false },
  vultr: { gpus: ["h100", "a100", "l40s", "mi300x"], factor: 1.12, regions: ["US-NJ", "AS-JP"], confirmed: false },
  scaleway: { gpus: ["h100", "l40s", "l4"], factor: 1.15, regions: ["EU-FR"], confirmed: false },
};

// Small deterministic PRNG so every build shows the same sample data.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function round(n: number, d = 2) {
  const p = 10 ** d;
  return Math.round(n * p) / p;
}

function buildOffers(): Offer[] {
  const out: Offer[] = [];
  const r = rng(42);
  for (const p of providers) {
    const c = catalog[p.id];
    for (const g of c.gpus) {
      for (const count of [1, 8]) {
        if (count === 1 && ["b200", "h200"].includes(g) && r() > 0.5) continue;
        const region = c.regions[Math.floor(r() * c.regions.length)];
        const jitter = 0.92 + r() * 0.16;
        out.push({
          id: `${p.id}-${g}-${count}x`,
          providerId: p.id,
          gpuId: g,
          gpuCount: count,
          pricePerGpuHour: round(basePrice[g] * c.factor * jitter * (count === 8 ? 0.97 : 1)),
          region,
          priceType: c.confirmed ? "Confirmed" : "Catalog",
          available: Math.max(1, Math.round(r() * (count === 8 ? 6 : 24))),
          storagePerGbMonth: round(0.05 + r() * 0.1, 3),
          egressPerGb: p.id === "lambda" || p.id === "akash" ? 0 : round(r() * 0.09, 3),
        });
      }
    }
  }
  return out;
}

export const offers: Offer[] = buildOffers();

export const providerById = (id: string) => providers.find((p) => p.id === id)!;
export const gpuById = (id: string) => gpus.find((g) => g.id === id)!;

export type PricePoint = { date: string; median: number; low: number };

// 60 days of daily median and lowest price per GPU, with a weekend dip
// and a slow drift so the Radar has real shapes to show.
export function priceHistory(gpuId: string, days = 60): PricePoint[] {
  const r = rng(gpuId.split("").reduce((a, ch) => a + ch.charCodeAt(0) * 31, 7));
  const base = basePrice[gpuId];
  const end = Date.UTC(2026, 11, 4);
  const pts: PricePoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const t = end - i * 864e5;
    const dow = new Date(t).getUTCDay();
    const weekend = dow === 0 || dow === 6 ? 0.93 : 1;
    const drift = 1 + 0.08 * Math.sin((days - i) / 11) - (days - i) * 0.0012;
    const noise = 0.97 + r() * 0.06;
    const median = round(base * drift * weekend * noise);
    pts.push({ date: new Date(t).toISOString().slice(0, 10), median, low: round(median * (0.8 + r() * 0.08)) });
  }
  return pts;
}

export const openCalls = [
  { id: "oc-1041", title: "Fine-tune a 70B model on legal contracts", gpus: "8x H100 or better", hours: 120, closes: "2026-12-06T12:00:00Z", bids: 6 },
  { id: "oc-1038", title: "Serve a 32B chat model for a pilot", gpus: "2x L40S, 30 days", hours: 720, closes: "2026-12-05T18:00:00Z", bids: 11 },
  { id: "oc-1035", title: "Stable diffusion LoRA batch, 40k images", gpus: "4x RTX 4090", hours: 36, closes: "2026-12-08T00:00:00Z", bids: 3 },
  { id: "oc-1029", title: "Pre-train a 1B model from scratch", gpus: "16x H100, InfiniBand", hours: 400, closes: "2026-12-10T09:00:00Z", bids: 4 },
];
