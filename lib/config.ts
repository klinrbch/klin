import { robinhoodChain } from "./chains";

// Everything here is public and set through NEXT_PUBLIC_ environment variables in Vercel.

// The wallet connection and the token both live on Robinhood Chain. KLIN never takes payments:
// users rent directly from each provider.
export const targetChain = robinhoodChain;

const address = process.env.NEXT_PUBLIC_TOKEN_CA || "";

export const token = {
  symbol: process.env.NEXT_PUBLIC_TOKEN_SYMBOL || "$KLIN",
  chain: process.env.NEXT_PUBLIC_TOKEN_CHAIN || "Robinhood Chain",
  address,
  // Defaults to the token's page on the Robinhood Chain explorer once the address is set.
  explorer: process.env.NEXT_PUBLIC_TOKEN_EXPLORER_URL || (address ? `${robinhoodChain.blockExplorers.default.url}/token/${address}` : ""),
  buyUrl: process.env.NEXT_PUBLIC_TOKEN_BUY_URL || "",
};
