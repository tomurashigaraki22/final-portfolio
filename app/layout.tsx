import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const sans = Geist({ variable: "--font-geist", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const title = "Tomiwa Raphael — Fullstack & Blockchain Engineer";
const description =
  "8+ years shipping production systems across web, mobile and blockchain.";

export const metadata: Metadata = {
  // Required so the generated OG image resolves to an absolute URL.
  metadataBase: new URL("https://portfolio.devtomiwa.site"),
  title,
  description,
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Tomiwa Raphael",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    creator: "@dev_tomiwa",
  },
};

export const viewport: Viewport = { themeColor: "#fafaf9" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
