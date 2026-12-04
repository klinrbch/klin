import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap page-head stack">
      <h1>This page isn&apos;t here</h1>
      <p className="lede">The link may be old, or the offer it pointed to was rented out. Start from a job or the market instead.</p>
      <p><Link className="btn" href="/">Plan a job</Link> <Link className="btn ghost" href="/market">Open the market</Link></p>
    </section>
  );
}
