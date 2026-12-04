import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <section className="wrap page-head stack" style={{ maxWidth: 760 }}>
      <h1>Terms of use</h1>
      <p className="small muted">Last updated December 4, 2026</p>
      <h2>What KLIN is</h2>
      <p>KLIN is a free tool that compares GPU prices and estimates what a job will cost. It does not sell compute, take payments, hold funds or act for you with any provider.</p>
      <h2>Prices and estimates</h2>
      <p>Live prices come from providers&apos; public feeds and can change or disappear at any moment. Listed prices are taken from providers&apos; pricing pages. Run times and totals are estimates. The price you pay is whatever the provider charges at checkout, and your contract for compute is with that provider.</p>
      <h2>Things you post</h2>
      <p>Open calls and run reports are public. Don&apos;t post personal data, contact details, links or anything you don&apos;t have the right to share. KLIN may remove posts that are spam, abusive or misleading.</p>
      <h2>Wallets and the token</h2>
      <p>Connecting a wallet only shows your address in this browser. KLIN never asks for your seed phrase or private keys and never asks you to sign a transaction. Information about the KLIN token is not financial advice.</p>
      <h2>No warranty</h2>
      <p>KLIN is provided as is, without warranties of any kind. To the extent the law allows, KLIN is not liable for losses from using it, including relying on a price or estimate.</p>
    </section>
  );
}
