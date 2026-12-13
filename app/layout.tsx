import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Background } from "@/components/background";
import { QUIET_EVENTS } from "@/lib/quiet";
import { THEME_BOOT } from "@/lib/theme";
import "./globals.css";

// Both faces are variable fonts, self-hosted and preloaded. The sans face gets a metric-adjusted
// fallback so the headline does not shift when it arrives; the mono face keeps the system stack.
const geist = localFont({ src: "./fonts/Geist-Variable.woff2", variable: "--font-geist", weight: "400 700", display: "swap" });
const geistMono = localFont({ src: "./fonts/GeistMono-Variable.woff2", variable: "--font-geist-mono", weight: "400 700", display: "swap", adjustFontFallback: false });

const SITE = "https://os.xcy.cx";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "xcyOS · atomic void, zero overhead",
  description: "xcyOS: bleeding-edge Void Linux, fortified with snapshot rollback and tuned for low-latency Wayland. Two images: syndr and yarro, or niri, Hyprland and mango. Limine · snapper · xcy.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "xcyOS",
    description: "Atomic resilience at bare-metal Void speed. The raw speed of runit meets immutable-style system safety. Break nothing. Optimize everything.",
    url: SITE,
    siteName: "xcyOS",
    type: "website",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "The xcyOS glass cube in ASCII above the line: atomic void. zero overhead." }],
  },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
};

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // the boot script may set data-theme before React hydrates, hence suppressHydrationWarning
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* before anything paints: the stored theme, and no document-level animation listeners (lib/quiet.ts) */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT + (QUIET_EVENTS && ";" + QUIET_EVENTS) }} />
        {/* cards wait for a script to reveal them; without scripts they are simply shown */}
        <noscript><style>{".rv{opacity:1!important;transform:none!important}"}</style></noscript>
      </head>
      <body className="crt">
        <Background />
        <div className="crt-glass" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
