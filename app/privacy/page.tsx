import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <section className="wrap page-head stack" style={{ maxWidth: 760 }}>
      <h1>Privacy</h1>
      <p className="small muted">Last updated December 4, 2026</p>
      <h2>No accounts</h2>
      <p>KLIN has no sign-up and stores no names or email addresses.</p>
      <h2>What stays in your browser</h2>
      <p>Price alerts, the keys that let you take down your own open calls, and your wallet connection are kept in your browser&apos;s local storage. Clearing site data removes them.</p>
      <h2>What KLIN stores</h2>
      <p>Open calls and run reports you choose to post, with a one-way hash of your IP address used only to limit spam. KLIN never stores the address itself.</p>
      <h2>Job descriptions</h2>
      <p>When you describe a job, the text is sent to an AI model through Vercel AI Gateway to read it. It is not stored by KLIN.</p>
      <h2>Hosting</h2>
      <p>KLIN runs on Vercel, which keeps standard request logs.</p>
    </section>
  );
}
