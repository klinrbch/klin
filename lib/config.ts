import { base } from "viem/chains";

// Everything here is public and set through NEXT_PUBLIC_ environment variables in Vercel.

// Wallet sign-in runs on Base. KLIN never takes payments: users rent directly from each provider.
export const targetChain = base;

export const token = {
  symbol: process.env.NEXT_PUBLIC_TOKEN_SYMBOL || "$KLIN",
  chain: process.env.NEXT_PUBLIC_TOKEN_CHAIN || "Base",
  address: process.env.NEXT_PUBLIC_TOKEN_CA || "",
  explorer: process.env.NEXT_PUBLIC_TOKEN_EXPLORER_URL || "",
  buyUrl: process.env.NEXT_PUBLIC_TOKEN_BUY_URL || "",
};
