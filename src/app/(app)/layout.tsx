import { Suspense } from "react";
import { requireAccess } from "@/lib/server/guard";
import { Loading } from "@/components/ui/controls";
import { FinanceApp } from "@/components/finance-app";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireAccess();
  return (
    <>
      <Suspense
        fallback={
          <main className="bootstrap-loading">
            <Loading layout="shell" />
          </main>
        }
      >
        <FinanceApp />
      </Suspense>
      {children}
    </>
  );
}
