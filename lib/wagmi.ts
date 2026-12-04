import { createConfig, http } from "wagmi";
import { base, baseSepolia } from "wagmi/chains";
import { injected } from "wagmi/connectors/injected";
import { coinbaseWallet } from "wagmi/connectors/coinbaseWallet";

export const wagmiConfig = createConfig({
  chains: [baseSepolia, base],
  connectors: [injected(), coinbaseWallet({ appName: "KLIN", preference: { options: "all" } })],
  transports: { [baseSepolia.id]: http(), [base.id]: http() },
  ssr: true,
});

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig;
  }
}
