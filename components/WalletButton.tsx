"use client";
import { useEffect, useState } from "react";
import { useConnection, useDisconnect, useSwitchChain } from "wagmi";
import { targetChain } from "@/lib/config";
import { useWalletDialog } from "./WalletDialog";

export const short = (a?: string) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");

export function WalletButton() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { address, chainId, isConnected } = useConnection();
  const disconnect = useDisconnect();
  const switchChain = useSwitchChain();
  const { open } = useWalletDialog();

  if (!mounted || !isConnected) {
    return <button className="btn wallet-btn" type="button" onClick={open}>Connect wallet</button>;
  }
  if (chainId !== targetChain.id) {
    return (
      <button className="btn wallet-btn warn" type="button" onClick={() => switchChain.mutate({ chainId: targetChain.id })}>
        Switch to {targetChain.name}
      </button>
    );
  }
  return (
    <details className="wallet-menu">
      <summary className="btn ghost wallet-btn"><span className="wallet-dot on" aria-hidden="true" />{short(address)}</summary>
      <div className="wallet-pop">
        <p className="small muted">Connected on {targetChain.name}</p>
        <a href="/rentals">My rentals</a>
        <button type="button" className="chip" onClick={() => disconnect.mutate()}>Disconnect</button>
      </div>
    </details>
  );
}
