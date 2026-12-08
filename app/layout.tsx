import type { Metadata } from "next";
import Link from "next/link";
import { Bricolage_Grotesque, IBM_Plex_Sans } from "next/font/google";
import { Logo } from "@/components/Logo";
import { Nav } from "@/components/Nav";
import { Providers } from "@/components/Providers";
import { WalletButton } from "@/components/WalletButton";
import { REPO_URL, siteUrl, X_URL } from "@/lib/site";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body", display: "swap" });

const description = "Describe the job you need to run. KLIN prices it against live GPU offers from 7 clouds and gives you plans that meet your deadline and budget.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "KLIN: plan, price and source GPU jobs", template: "%s | KLIN" },
  icons: { icon: "/favicon.svg" },
  description,
  applicationName: "KLIN",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "KLIN", title: "KLIN: plan, price and source GPU jobs", description, url: "/" },
  twitter: { card: "summary_large_image", site: "@klinrbch", title: "KLIN: plan, price and source GPU jobs", description },
};

export const viewport = { themeColor: "#18222b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Providers>
        <div className="staging">
          <div className="wrap">You rent directly from each provider. KLIN never handles your money and charges no fee.</div>
        </div>
        <header className="site-head">
          <div className="wrap">
            <Link href="/" className="brand" aria-label="KLIN home">
              <Logo /> KLIN
            </Link>
            <Nav />
            <div className="head-right">
              <WalletButton />
            </div>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-foot">
          <div className="wrap">
            <p>KLIN compares GPU offers. You rent and pay on the provider&apos;s own site.</p>
            <p>
              <Link href="/token">Token</Link>&nbsp;&nbsp;&nbsp;<Link href="/docs">API and docs</Link>&nbsp;&nbsp;&nbsp;<Link href="/providers">Providers</Link>&nbsp;&nbsp;&nbsp;<Link href="/terms">Terms</Link>&nbsp;&nbsp;&nbsp;<Link href="/privacy">Privacy</Link>&nbsp;&nbsp;&nbsp;<a href={REPO_URL} target="_blank" rel="noreferrer">GitHub</a>&nbsp;&nbsp;&nbsp;<a href={X_URL} target="_blank" rel="noreferrer">X</a>
            </p>
          </div>
        </footer>
        </Providers>
      </body>
    </html>
  );
}
