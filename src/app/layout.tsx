import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const thai = localFont({
  src: [
    {
      path: "./fonts/IBMPlexSansThai-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/IBMPlexSansThai-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/IBMPlexSansThai-SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-thai",
  display: "swap",
  fallback: ["Tahoma", "system-ui", "sans-serif"],
});
const ui = localFont({
  src: "./fonts/Inter-Variable.woff2",
  weight: "100 900",
  variable: "--font-ui",
  display: "swap",
  adjustFontFallback: false,
});
const mono = localFont({
  src: "./fonts/JetBrainsMono-Variable.woff2",
  weight: "100 800",
  variable: "--font-mono",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "MyMoney · จัดสรรเงินรายเดือน",
  description: "จัดงบ บันทึกรายจ่าย และแยกเงินเก็บในแต่ละเดือน",
  // Home Screen launch on iPhone: full screen, no Safari chrome.
  appleWebApp: { capable: true, title: "MyMoney", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: "#121212",
};
export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" className={`${ui.variable} ${mono.variable} ${thai.variable}`}>
      <body>{children}</body>
    </html>
  );
}
