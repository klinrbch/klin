import { base, baseSepolia } from "viem/chains";
import { isAddress, type Address } from "viem";

// Everything here is public and set through NEXT_PUBLIC_ environment variables in Vercel.
// Nothing in this file is a secret.

const network = process.env.NEXT_PUBLIC_KLIN_NETWORK === "mainnet" ? "mainnet" : "testnet";
export const targetChain = network === "mainnet" ? base : baseSepolia;

// Circle's official USDC contracts: https://developers.circle.com/stablecoins/usdc-contract-addresses
export const USDC: Record<number, Address> = {
  [base.id]: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  [baseSepolia.id]: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
};
export const usdcAddress = USDC[targetChain.id];

const treasuryRaw = process.env.NEXT_PUBLIC_TREASURY_ADDRESS || "";
export const treasury: Address | null = isAddress(treasuryRaw) ? (treasuryRaw as Address) : null;

// demo: no wallet address to receive payments yet, so orders are simulated.
// test: real wallet flow with test USDC on Base Sepolia. No real money moves.
// live: real USDC on Base mainnet.
export type PayMode = "demo" | "test" | "live";
export const payMode: PayMode = !treasury ? "demo" : network === "mainnet" ? "live" : "test";

export const feePercent = Math.max(0, Number(process.env.NEXT_PUBLIC_KLIN_FEE_PERCENT || 0));

export const explorerUrl = targetChain.blockExplorers.default.url;

export const token = {
  symbol: process.env.NEXT_PUBLIC_TOKEN_SYMBOL || "$KLIN",
  chain: process.env.NEXT_PUBLIC_TOKEN_CHAIN || "Base",
  address: process.env.NEXT_PUBLIC_TOKEN_CA || "",
  explorer: process.env.NEXT_PUBLIC_TOKEN_EXPLORER_URL || "",
  buyUrl: process.env.NEXT_PUBLIC_TOKEN_BUY_URL || "",
};

export const modeCopy: Record<PayMode, { label: string; line: string }> = {
  demo: { label: "Demo mode", line: "No payment is taken. Orders are simulated so you can try the flow." },
  test: { label: "Test mode", line: "Payments use test USDC on Base Sepolia. No real money moves." },
  live: { label: "Live", line: "Payments use real USDC on Base." },
};
