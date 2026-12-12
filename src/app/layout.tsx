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
const numerals = localFont({
  src: "./fonts/Manrope-Variable.ttf",
  weight: "400 600",
  variable: "--font-numerals",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "MyMoney · จัดสรรเงินรายเดือน",
  description: "จัดงบ บันทึกรายจ่าย และแยกเงินเก็บในแต่ละเดือน",
  // Home Screen launch on iPhone: full screen, no Safari chrome.
  appleWebApp: { capable: true, title: "MyMoney", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2faf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1b1e" },
  ],
};
const themeScript = `try{var t=localStorage.getItem("mymoney-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" className={`${numerals.variable} ${thai.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
