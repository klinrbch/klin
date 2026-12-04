import { offers } from "./data";
import { runCost } from "./cost";
import { feePercent } from "./config";

export const LIMITS = { maxHours: 720, maxStorageGb: 2000 };

export type QuoteInput = { offerId: string; nodes: number; hours: number; storageGb: number };

// One function prices an order, used by the checkout page and re-run on the server,
// so a buyer can never change the price from the browser.
export function quote({ offerId, nodes, hours, storageGb }: QuoteInput) {
  const offer = offers.find((o) => o.id === offerId);
  if (!offer) return { error: "That offer no longer exists." } as const;
  if (!Number.isInteger(nodes) || nodes < 1 || nodes > offer.available) return { error: `Pick between 1 and ${offer.available} nodes.` } as const;
  if (!Number.isInteger(hours) || hours < 1 || hours > LIMITS.maxHours) return { error: `Pick between 1 and ${LIMITS.maxHours} hours.` } as const;
  if (!Number.isInteger(storageGb) || storageGb < 0 || storageGb > LIMITS.maxStorageGb) return { error: `Storage must be 0 to ${LIMITS.maxStorageGb} GB.` } as const;
  const cost = runCost({ offer, nodes, hours, storageGb, egressGb: 0 });
  const subtotal = Math.ceil(cost.total * 100) / 100;
  const fee = Math.ceil(subtotal * feePercent) / 100;
  const total = Math.round((subtotal + fee) * 100) / 100;
  // USDC has 6 decimals.
  const units = BigInt(Math.round(total * 100)) * 10_000n;
  return { offer, cost, subtotal, fee, total, units } as const;
}
