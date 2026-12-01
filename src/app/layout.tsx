import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { requireAccess } from "@/lib/server/guard";
import { Loading } from "@/components/ui/controls";
import { FinanceApp } from "@/components/finance-app";
import "./globals.css";
const noto = localFont({
  src: "./fonts/NotoSansThai.ttf",
  weight: "400 600",
  display: "swap",
  fallback: ["Tahoma", "system-ui", "sans-serif"],
});
export const metadata: Metadata = {
  title: "MyMoney · จัดสรรเงินรายเดือน",
  description: "จัดงบ บันทึกรายจ่าย และแยกเงินเก็บในแต่ละเดือน",
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
export const dynamic = "force-dynamic";
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireAccess();
  return (
    <html lang="th" className={noto.className}>
      <body>
        <Suspense fallback={<main className="bootstrap-loading"><Loading layout="shell" /></main>}>
          <FinanceApp />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
