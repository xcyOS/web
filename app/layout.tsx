import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Background } from "@/components/background";
import { Footer, TopBar } from "@/components/chrome";
import { PUBLISHED } from "@/lib/links";
import { QUIET_EVENTS } from "@/lib/quiet";
import { THEME_BOOT } from "@/lib/theme";
import "./themes.css";
import "./globals.css";
import "./pages.css";

// Both faces are variable fonts, self-hosted and preloaded. The sans face gets a metric-adjusted
// fallback so the headline does not shift when it arrives; the mono face keeps the system stack.
const geist = localFont({ src: "./fonts/Geist-Variable.woff2", variable: "--font-geist", weight: "400 700", display: "swap" });
const geistMono = localFont({ src: "./fonts/GeistMono-Variable.woff2", variable: "--font-geist-mono", weight: "400 700", display: "swap", adjustFontFallback: false });
// Figures only: the dot-matrix face is 5 KB, and as wide as the mono face it stands in for. Its point
// is a cross that reads as a comma, so full stops and commas come from the mono face.
const doto = localFont({ src: "./fonts/Doto-Variable.woff2", variable: "--font-doto", weight: "400 900", display: "swap", adjustFontFallback: false, declarations: [{ prop: "unicode-range", value: "U+20-2B, U+2D, U+2F-7E, U+D7" }] });

const SITE = "https://os.xcy.cx";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // search engines are let in once there is something to download
  ...(!PUBLISHED && { robots: { index: false, follow: false } }),
  title: "xcyOS · Zero overhead, Void underneath",
  description: "xcyOS: a fast, quiet Linux distribution on Void Linux (glibc, runit, xbps). It owns its stack: oxcyde, a Rust compositor and shell on an infinite canvas, two tuned 7.3 kernels with BORE, a std-only system tool, updates that roll back, and one way in: signed packages.",
  alternates: { canonical: "/" },
  applicationName: "xcyOS",
  openGraph: {
    title: "xcyOS",
    description: "A fast, quiet Linux on Void. Its own Rust desktop on an infinite canvas, two tuned kernels, a system tool with no dependencies, and updates that roll back.",
    url: SITE,
    siteName: "xcyOS",
    type: "website",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "xcyOS: the imp, whose horns and tusks make an X, above the line Zero overhead, Void underneath." }],
  },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
};

export const viewport: Viewport = { themeColor: "#08090c", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // the boot script may set data-theme before React hydrates, hence suppressHydrationWarning
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${doto.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* before anything paints: the stored theme, and no document-level animation listeners (lib/quiet.ts) */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT + (QUIET_EVENTS && ";" + QUIET_EVENTS) }} />
      </head>
      <body className="crt" id="top">
        <Background />
        <div className="crt-glass" aria-hidden="true" />
        <TopBar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
