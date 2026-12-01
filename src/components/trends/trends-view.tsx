"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client/api";
import { bangkokToday, formatMonth, monthOf } from "@/lib/domain/calendar";
import {
  totalKnown,
  type History,
  type HistoryMonth,
} from "@/lib/domain/history";
import { formatMoney } from "@/lib/domain/money";
import type { Category } from "@/lib/domain/models";
import { ChartWithTable } from "./chart-with-table";
import { EmptyState, Loading, Notice } from "../ui/controls";
import { SnapshotForm } from "../snapshot-form";
const money = (v: number | null) => (v === null ? "N/A" : formatMoney(v));
const percent = (v: number | null) =>
  v === null
    ? "N/A"
    : `${(v * 100).toLocaleString("th-TH", { maximumFractionDigits: 2 })}%`;
export function TrendsView({
  month,
  query,
  categories,
  navigate,
  onDirty,
}: {
  month: string;
  query: string;
  categories: Category[];
  navigate: (path: string) => void;
  onDirty: (dirty: boolean) => void;
}) {
  const params = new URLSearchParams(query),
    year = params.get("year"),
    categoryId = params.get("categoryId") ?? "",
    portfolio = params.get("tab") === "portfolio";
  const endpoint = `/trends?${new URLSearchParams({ month, ...(year ? { year } : {}), ...(categoryId ? { categoryId } : {}) })}`;
  const [state, setState] = useState<{ url: string; data: History } | null>(
      null,
    ),
    [error, setError] = useState<{ url: string; message: string } | null>(null),
    [retry, setRetry] = useState(0),
    version = useRef(0);
  const reload = useCallback(() => {
    setRetry((v) => v + 1);
  }, []);
  useEffect(() => {
    const controller = new AbortController(),
      n = ++version.current;
    void api<History>(endpoint, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted && n === version.current) {
          setState({ url: endpoint, data });
          setError(null);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted && n === version.current)
          setError({ url: endpoint, message: e.message });
      });
    return () => controller.abort();
  }, [endpoint, retry]);
  function select(name: string, value: string) {
    const next = new URLSearchParams(query);
    next.set("month", month);
    if (value) next.set(name, value);
    else next.delete(name);
    navigate(`/trends?${next}`);
  }
  const data = state?.url === endpoint ? state.data : null,
    rows = data?.months ?? [],
    labels = rows.map((r) => r.month);
  const series = (name: string, key: keyof HistoryMonth, pattern = false) => ({
    name,
    values: rows.map((r) => r[key] as number | null),
    pattern,
  });
  const income = totalKnown(rows.map((r) => r.incomeSatang)),
    saving = totalKnown(rows.map((r) => r.savingSatang));
  const title = year
    ? `มกราคม–ธันวาคม ${year}`
    : rows.length
      ? `${formatMonth(rows[0].month)} – ${formatMonth(rows[11].month)}`
      : "12 เดือน";
  return (
    <>
      <div className="section-tabs" aria-label="มุมมองแนวโน้ม">
        <button aria-pressed={!portfolio} onClick={() => select("tab", "")}>
          ใช้จ่าย
        </button>
        <button
          aria-pressed={portfolio}
          onClick={() => select("tab", "portfolio")}
        >
          เงินเก็บและพอร์ต
        </button>
      </div>
      <div className="filters">
        <label>
          ช่วงเวลา
          <select
            value={year ? "year" : "rolling"}
            onChange={(e) =>
              select("year", e.target.value === "year" ? month.slice(0, 4) : "")
            }
          >
            <option value="rolling">12 เดือนถึงเดือนที่เลือก</option>
            <option value="year">รายปี ม.ค.–ธ.ค.</option>
          </select>
        </label>
        {year && (
          <label>
            ปี (ค.ศ.)
            <input
              type="number"
              min="1000"
              max="9999"
              key={year}
              defaultValue={year}
              onBlur={(e) => {
                if (/^[1-9]\d{3}$/.test(e.target.value))
                  select("year", e.target.value);
              }}
            />
          </label>
        )}
        <label>
          หมวดงบเทียบยอดจริง
          <select
            value={categoryId}
            onChange={(e) => select("categoryId", e.target.value)}
          >
            <option value="">ทุกหมวด (ใช้จ่าย + เก็บ/ลงทุน)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.archivedAt ? " (เก็บถาวร)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error?.url === endpoint ? (
        <Notice error>
          {error.message}
          <button onClick={reload}>ลองอีกครั้ง</button>
        </Notice>
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <div className="section-head">
            <div>
              <h2>{title}</h2>
              <p className="muted">ข้อมูลที่บันทึกจริง · THB · Asia/Bangkok</p>
            </div>
          </div>
          {rows.some((r) => r.month >= monthOf(bangkokToday())) && (
            <Notice>
              เดือนปัจจุบันยังไม่สิ้นสุดและเดือนอนาคตยังไม่เริ่ม
              ยอดอาจเปลี่ยนแปลงได้ รายการประจำล่วงหน้ารวมในยอดจริงแล้ว (
              {money(totalKnown(rows.map((r) => r.futureRecurringSatang)))} บาท)
            </Notice>
          )}
          {!rows.some(
            (r) => r.expenseSatang !== null || r.valueSatang !== null,
          ) && (
            <EmptyState title="ยังไม่มีข้อมูลในช่วงนี้">
              N/A หมายถึงยังไม่มีข้อมูล ไม่ใช่ยอดศูนย์
              เลือกช่วงอื่นหรือเริ่มบันทึกในหน้าเดือน
            </EmptyState>
          )}
          {portfolio ? (
            <>
              <div className="metrics">
                <div>
                  <span>เก็บ/ลงทุนรวม C</span>
                  <strong>{money(saving)}</strong>
                </div>
                <div>
                  <span>รายได้รวม I</span>
                  <strong>{money(income)}</strong>
                </div>
                <div>
                  <span>อัตราเงินเก็บ ΣC / ΣI</span>
                  <strong>
                    {percent(
                      saving === null || !income ? null : saving / income,
                    )}
                  </strong>
                </div>
              </div>
              <ChartWithTable
                title="เงินเก็บและรายได้"
                labels={labels}
                series={[
                  series("เก็บ/ลงทุน C", "savingSatang"),
                  series("รายได้ I", "incomeSatang"),
                ]}
                format={money}
              />
              <ChartWithTable
                title="อัตราเงินเก็บ C / I"
                labels={labels}
                series={[series("อัตราเงินเก็บ", "savingsRate")]}
                format={percent}
                unit="สัดส่วน"
                line
              />
              <ChartWithTable
                title="มูลค่าพอร์ตสิ้นเดือน V"
                labels={labels}
                series={[series("มูลค่าพอร์ต", "valueSatang")]}
                format={money}
                line
              />
              <ChartWithTable
                title="การเติบโตของพอร์ต"
                labels={labels}
                series={[
                  series("การเติบโต", "growth"),
                  series("หักเงินเก็บเดือนนี้", "adjustedGrowth", true),
                ]}
                format={percent}
                unit="สัดส่วน"
                line
              />
            </>
          ) : (
            <>
              <ChartWithTable
                title="ค่าใช้จ่ายรายเดือน S"
                labels={labels}
                series={[series("ใช้จ่าย (ไม่รวมเงินเก็บ)", "expenseSatang")]}
                format={money}
              />
              <ChartWithTable
                title="การเปลี่ยนแปลงค่าใช้จ่าย MoM"
                labels={labels}
                series={[series("เทียบเดือนก่อน", "mom")]}
                format={percent}
                unit="สัดส่วน"
                line
              />
              <ChartWithTable
                title={`งบเทียบยอดจริง · ${categories.find((c) => c.id === categoryId)?.name ?? "ทุกหมวด"}`}
                labels={labels}
                series={[
                  series("งบ", "budgetSatang"),
                  series("ยอดจริง", "actualSatang"),
                  series("เหลือ (ติดลบ = เกินงบ)", "remainingSatang"),
                ]}
                format={money}
              />
              <ChartWithTable
                title="เหลือ/เกินงบเป็นสัดส่วนของงบ"
                labels={labels}
                series={[series("เหลือ (ติดลบ = เกินงบ)", "remainingRate")]}
                format={percent}
                unit="สัดส่วน"
                line
              />
            </>
          )}
          <details className="surface">
            <summary>สูตรและข้อจำกัดของตัวเลข</summary>
            <p>
              S = ใช้จ่าย ไม่รวมเงินเก็บ · C = เงินเก็บ/ลงทุนที่บันทึก · I =
              เงินเดือน + รายได้เสริม · V = snapshot สิ้นเดือน
            </p>
            <p>
              MoM = (S − S เดือนก่อน) / S เดือนก่อน · อัตราเงินเก็บ = C / I ·
              รวมช่วง = ΣC / ΣI
            </p>
            <p>
              การเติบโต = (V − V เดือนก่อน) / V เดือนก่อน · หักเงินเก็บ = (V − V
              เดือนก่อน − C) / V เดือนก่อน
            </p>
            <p>
              ฐานเป็นศูนย์หรือขาดข้อมูลแสดง N/A ไม่ข้ามเดือนที่ snapshot หาย
              สูตรหักเงินเก็บไม่ใช่ผลตอบแทนการลงทุนที่แม่นยำ
              เพราะไม่ปรับเงินถอนและเวลาที่เติมเงิน
              หมวดที่เลือกมีผลเฉพาะงบเทียบยอดจริง
            </p>
          </details>
        </>
      )}
      <SnapshotForm
        key={month}
        month={month}
        onDirty={onDirty}
        onSaved={reload}
      />
    </>
  );
}
