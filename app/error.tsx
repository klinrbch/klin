"use client";
import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="wrap page-head stack">
      <h1>This page didn&apos;t load</h1>
      <p className="lede">Something went wrong on KLIN&apos;s side while loading prices. Try again, and if it keeps happening, come back in a few minutes.</p>
      <p><button className="btn" type="button" onClick={reset}>Try again</button> <Link className="btn ghost" href="/">Go home</Link></p>
    </section>
  );
}
