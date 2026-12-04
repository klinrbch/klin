import type { Metadata } from "next";
import Link from "next/link";
import { Bricolage_Grotesque, IBM_Plex_Sans } from "next/font/google";
import { Logo } from "@/components/Logo";
import { Nav } from "@/components/Nav";
import { Providers } from "@/components/Providers";
import { WalletButton } from "@/components/WalletButton";
import { modeCopy, payMode } from "@/lib/config";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: "KLIN: plan, price and source GPU jobs", template: "%s | KLIN" },
  icons: { icon: "/favicon.svg" },
  description: "Describe the job you need to run. KLIN compares GPU offers across 8 clouds and gives you priced plans that meet your deadline and budget.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Providers>
        <div className="staging">
          <div className="wrap">{modeCopy[payMode].label}: {modeCopy[payMode].line} GPU prices and provider scores are sample data.</div>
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
            <p>Pay from your own wallet. KLIN never holds your keys.</p>
            <p>
              <Link href="/token">Token</Link>&nbsp;&nbsp;&nbsp;<Link href="/rentals">My rentals</Link>&nbsp;&nbsp;&nbsp;<Link href="/docs">API and docs</Link>&nbsp;&nbsp;&nbsp;<Link href="/providers">Provider scores</Link>
            </p>
          </div>
        </footer>
        </Providers>
      </body>
    </html>
  );
}
