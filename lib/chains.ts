import { defineChain } from "viem";

// Robinhood Chain mainnet. Values from https://docs.bitquery.io/docs/blockchain/robinhood/robinhood-chain-rpc-chain-id/
// The public RPC is rate-limited: set NEXT_PUBLIC_ROBINHOOD_RPC_URL to a provider endpoint (Alchemy, QuickNode) for production.
export const robinhoodChain = defineChain({
  id: 4663,
  name: "Robinhood Chain",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: [process.env.NEXT_PUBLIC_ROBINHOOD_RPC_URL || "https://rpc.mainnet.chain.robinhood.com"] },
  },
  blockExplorers: {
    default: { name: "Blockscout", url: "https://robinhoodchain.blockscout.com" },
  },
});
