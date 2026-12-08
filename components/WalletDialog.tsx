"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useConnect, useConnection, useConnectors } from "wagmi";

const Ctx = createContext<{ open: () => void }>({ open: () => {} });
export const useWalletDialog = () => useContext(Ctx);

const NAMES: Record<string, string> = { injected: "Browser wallet", coinbaseWalletSDK: "Coinbase Wallet" };
const HINTS: Record<string, string> = {
  injected: "MetaMask, Rabby, Robinhood Wallet or any wallet built into your browser",
  coinbaseWalletSDK: "Scan a QR code with the Coinbase Wallet app on your phone",
};

export function WalletDialogProvider({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const connectors = useConnectors();
  const connect = useConnect();
  const { isConnected } = useConnection();
  const [error, setError] = useState("");

  useEffect(() => {
    if (isConnected) ref.current?.close();
  }, [isConnected]);

  // Wallets found through EIP-6963 show by name; the generic browser wallet shows only when none were found.
  const named = connectors.filter((c) => c.id !== "injected");
  const list = named.some((c) => c.type === "injected") ? named : connectors;

  return (
    <Ctx.Provider value={{ open: () => { setError(""); ref.current?.showModal(); } }}>
      {children}
      <dialog ref={ref} className="wallet-dialog" aria-labelledby="wallet-title" onClick={(e) => e.target === ref.current && ref.current?.close()}>
        <div className="stack">
          <h2 id="wallet-title" style={{ fontSize: "1.4rem" }}>Connect a wallet</h2>
          <p className="small muted">Connecting only shows your wallet address here. It doesn&apos;t create an account, and you don&apos;t need it to use KLIN. KLIN never asks for payment or your keys.</p>
          <ul className="wallet-list">
            {list.map((c) => (
              <li key={c.uid}>
                <button
                  type="button"
                  disabled={connect.isPending}
                  onClick={() =>
                    connect.mutate(
                      { connector: c },
                      { onError: (e) => setError(e.message.includes("rejected") ? "You closed the request in your wallet. Try again when you are ready." : e.message.split("\n")[0]) },
                    )
                  }
                >
                  {c.icon ? <img src={c.icon} alt="" width={28} height={28} /> : <span className="wallet-dot" aria-hidden="true" />}
                  <span>
                    <b>{NAMES[c.id] ?? c.name}</b>
                    {HINTS[c.id] && <span className="small muted" style={{ display: "block" }}>{HINTS[c.id]}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {connect.isPending && <p className="small" role="status">Check your wallet to approve the connection.</p>}
          {error && <p className="small" role="alert" style={{ color: "var(--warn)" }}>{error}</p>}
          <p className="small muted">
            No wallet yet? <a href="https://www.coinbase.com/wallet" target="_blank" rel="noreferrer">Get Coinbase Wallet</a> or <a href="https://metamask.io/download/" target="_blank" rel="noreferrer">MetaMask</a>, or use Coinbase Wallet above.
          </p>
          <form method="dialog"><button className="btn ghost" type="submit">Close</button></form>
        </div>
      </dialog>
    </Ctx.Provider>
  );
}
