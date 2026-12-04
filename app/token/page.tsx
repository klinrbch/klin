import type { Metadata } from "next";
import Link from "next/link";
import { TokenCA } from "@/components/TokenCA";
import { token } from "@/lib/config";

export const metadata: Metadata = { title: "Token" };

export default function TokenPage() {
  return (
    <>
      <section className="wrap page-head">
        <h1>{token.symbol}</h1>
        <p className="lede">The official contract address for the KLIN token. Only trust the address on this page.</p>
      </section>
      <section className="wrap stack" style={{ maxWidth: 820, ["--gap" as string]: "28px" }}>
        <TokenCA />
        <div className="card stack">
          <h2 style={{ fontSize: "1.4rem" }}>Stay safe</h2>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            <li>KLIN will never message you first or ask for your seed phrase.</li>
            <li>Before you buy, check the address matches this page letter for letter.</li>
            <li>Renting GPUs on KLIN only needs USDC. You never need the token to use the site.</li>
          </ul>
        </div>
        <p><Link className="btn ghost" href="/compose">Plan a GPU job</Link></p>
      </section>
    </>
  );
}
