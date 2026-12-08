// Static reference data: providers, GPU models and listed prices.
// Live prices come from lib/live.ts.

export type Provider = {
  id: string;
  name: string;
  url: string;
  deployUrl: string; // where a user starts a GPU on the provider's own site
  pricingUrl: string;
  kind: "Marketplace" | "Cloud" | "Decentralized";
  feed: "live" | "listed";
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
  priceType: "Live" | "Listed";
  tier: "Datacenter" | "Community";
  available: number | null; // nodes free right now, null when the provider doesn't say
  hostReliability: number | null; // share of time the host was up, when the provider publishes it
  storagePerGbMonth: number;
  egressPerGb: number;
  checkedAt: string;
};

export const providers: Provider[] = [
  { id: "vast", name: "Vast.ai", url: "https://vast.ai", deployUrl: "https://cloud.vast.ai/create/", pricingUrl: "https://vast.ai/pricing", kind: "Marketplace", feed: "live" },
  { id: "runpod", name: "Runpod", url: "https://www.runpod.io", deployUrl: "https://console.runpod.io/deploy", pricingUrl: "https://www.runpod.io/pricing", kind: "Cloud", feed: "live" },
  { id: "akash", name: "Akash Network", url: "https://akash.network", deployUrl: "https://console.akash.network", pricingUrl: "https://akash.network/pricing/gpus/", kind: "Decentralized", feed: "live" },
  { id: "lambda", name: "Lambda", url: "https://lambda.ai", deployUrl: "https://cloud.lambda.ai", pricingUrl: "https://lambda.ai/pricing", kind: "Cloud", feed: "listed" },
  { id: "crusoe", name: "Crusoe", url: "https://crusoe.ai", deployUrl: "https://console.crusoecloud.com", pricingUrl: "https://crusoe.ai/cloud/pricing", kind: "Cloud", feed: "listed" },
  { id: "vultr", name: "Vultr", url: "https://www.vultr.com", deployUrl: "https://my.vultr.com/deploy/", pricingUrl: "https://www.vultr.com/pricing/", kind: "Cloud", feed: "listed" },
  { id: "scaleway", name: "Scaleway", url: "https://www.scaleway.com", deployUrl: "https://console.scaleway.com/instance/servers/create", pricingUrl: "https://www.scaleway.com/en/pricing/gpu/", kind: "Cloud", feed: "listed" },
];

export const gpus: Gpu[] = [
  { id: "b200", name: "B200", vramGb: 180, tflops: 2250, family: "Blackwell" },
  { id: "h200", name: "H200", vramGb: 141, tflops: 989, family: "Hopper" },
  { id: "h100", name: "H100", vramGb: 80, tflops: 989, family: "Hopper" },
  { id: "mi300x", name: "MI300X", vramGb: 192, tflops: 1307, family: "CDNA 3" },
  { id: "rtxpro6000", name: "RTX PRO 6000", vramGb: 96, tflops: 500, family: "Blackwell" },
  { id: "a100", name: "A100 80GB", vramGb: 80, tflops: 312, family: "Ampere" },
  { id: "l40s", name: "L40S", vramGb: 48, tflops: 362, family: "Ada" },
  { id: "a6000", name: "RTX A6000", vramGb: 48, tflops: 155, family: "Ampere" },
  { id: "rtx5090", name: "RTX 5090", vramGb: 32, tflops: 209, family: "Blackwell" },
  { id: "rtx4090", name: "RTX 4090", vramGb: 24, tflops: 165, family: "Ada" },
  { id: "l4", name: "L4", vramGb: 24, tflops: 121, family: "Ada" },
];

// Published on-demand prices from each provider's pricing page, per GPU-hour in USD.
// These providers have no public price feed. When you re-check one against its pricing page, update its date.
// .github/workflows/listed-prices.yml opens an issue when a date is more than 30 days old.
export const listedChecked: Record<string, string> = {
  lambda: "2026-12-08",
  crusoe: "2026-12-08",
  vultr: "2026-12-04",
  scaleway: "2026-12-04",
};
export const checkedLabel = (providerId: string) =>
  new Date(`${listedChecked[providerId]}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export const listedPrices: { providerId: string; gpuId: string; price: number; counts: number[]; region: string; note?: string }[] = [
  { providerId: "lambda", gpuId: "b200", price: 7.69, counts: [8], region: "US" },
  { providerId: "lambda", gpuId: "h100", price: 3.79, counts: [1], region: "US", note: "PCIe" },
  { providerId: "lambda", gpuId: "h100", price: 4.59, counts: [8], region: "US" },
  { providerId: "lambda", gpuId: "a100", price: 3.19, counts: [8], region: "US" },
  { providerId: "crusoe", gpuId: "b200", price: 8.5, counts: [8], region: "US" },
  { providerId: "crusoe", gpuId: "h200", price: 5.4, counts: [8], region: "US" },
  { providerId: "crusoe", gpuId: "h100", price: 4.5, counts: [8], region: "US" },
  { providerId: "vultr", gpuId: "l40s", price: 1.671, counts: [1, 8], region: "Global" },
  { providerId: "vultr", gpuId: "a100", price: 2.397, counts: [1, 8], region: "Global" },
  { providerId: "scaleway", gpuId: "l4", price: 0.92, counts: [1, 8], region: "EU-FR", note: "€0.79 converted to USD" },
];

export const providerById = (id: string) => providers.find((p) => p.id === id)!;
export const gpuById = (id: string) => gpus.find((g) => g.id === id)!;
export type PricePoint = { date: string; median: number; low: number };
