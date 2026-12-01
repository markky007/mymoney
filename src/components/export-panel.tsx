"use client";
import { SectionHead } from "./ui/presentation";
import { useRef, useState } from "react";
import { Loading, Notice } from "./ui/controls";
export function ExportPanel() {
  const busy = useRef(false);
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  async function download(format: string) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/export?format=${format}`, {
        cache: "no-store",
      });
      if (!response.ok || !response.headers.get("Content-Disposition"))
        throw new Error(
          "ส่งออกไม่สำเร็จ กรุณาตรวจสอบการเข้าสู่ระบบแล้วลองอีกครั้ง",
        );
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = response.headers
        .get("Content-Disposition")!
        .match(/filename="([^"]+)"/)![1];
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <section className="surface export-panel" aria-busy={pending}>
      <SectionHead title="ส่งออกข้อมูล" description="ข้อมูลทุกเดือน · จำนวนเงินเป็นสตางค์ · ยังไม่มีการสำรองอัตโนมัติ" />
      <div className="actions export-actions">
        {[
          ["json", "JSON ทั้งระบบ"],
          ["transactions", "CSV รายการ"],
          ["budgets", "CSV งบ"],
          ["portfolio_snapshots", "CSV พอร์ต"],
          ["categories", "CSV หมวด"],
        ].map(([format, label]) => (
          <button
            key={format}
            className={format === "json" ? "primary" : undefined}
            disabled={pending}
            onClick={() => void download(format)}
          >
            {label}
          </button>
        ))}
      </div>
      {pending && <Loading layout="form" label="กำลังเตรียมไฟล์…" />}
      {error && <Notice error>{error}</Notice>}
    </section>
  );
}
