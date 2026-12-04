"use client";
import { useState } from "react";
import { token } from "@/lib/config";

// Shows the token's contract address once it is set in NEXT_PUBLIC_TOKEN_CA.
// Until then it says plainly that there is no token yet, so nobody trusts a fake address.
export function TokenCA({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const has = token.address.length > 0;

  async function copy() {
    await navigator.clipboard.writeText(token.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className={`ca-box${compact ? " compact" : ""}`}>
      <div className="ca-head">
        <b>{token.symbol} contract address</b>
        <span className="tag">{token.chain}</span>
      </div>
      {has ? (
        <>
          <div className="ca-row">
            <code className="ca-addr">{token.address}</code>
            <button type="button" className="btn" onClick={copy} aria-live="polite">{copied ? "Copied" : "Copy"}</button>
          </div>
          <p className="small muted">
            This is the only official address. Check it matches before you buy.
            {token.explorer && <> <a href={token.explorer} target="_blank" rel="noreferrer">View on explorer</a>.</>}
            {token.buyUrl && <> <a href={token.buyUrl} target="_blank" rel="noreferrer">Where to buy</a>.</>}
          </p>
        </>
      ) : (
        <>
          <div className="ca-row">
            <code className="ca-addr pending">Not launched yet</code>
          </div>
          <p className="small muted">The contract address will be posted here at launch. Any address you see before then is not ours.</p>
        </>
      )}
    </div>
  );
}
