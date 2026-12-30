import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Satoshi, from WatchUp's own brand files.
const satoshi = localFont({
  variable: "--font-satoshi",
  src: [
    { path: "./_city/fonts/Satoshi-Medium.otf", weight: "500" },
    { path: "./_city/fonts/Satoshi-Bold.otf", weight: "700" },
  ],
});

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

export const viewport: Viewport = { themeColor: "#080a0a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${satoshi.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
