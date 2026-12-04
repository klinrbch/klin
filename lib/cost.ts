import type { Offer } from "./data";

export type CostInput = {
  offer: Offer;
  nodes: number; // how many of the offer's nodes you rent
  hours: number;
  storageGb: number;
  egressGb: number;
};

export type CostBreakdown = {
  compute: number;
  storage: number;
  egress: number;
  total: number;
};

const HOURS_PER_MONTH = 730;

// Deterministic total cost: no AI involved, so every number can be checked by hand.
export function runCost({ offer, nodes, hours, storageGb, egressGb }: CostInput): CostBreakdown {
  const compute = offer.pricePerGpuHour * offer.gpuCount * nodes * hours;
  const storage = offer.storagePerGbMonth * storageGb * (hours / HOURS_PER_MONTH);
  const egress = offer.egressPerGb * egressGb;
  const total = compute + storage + egress;
  return { compute, storage, egress, total };
}

export const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n < 10 ? 2 : 0 });

export const rate = (n: number) => `$${n.toFixed(2)}`;
