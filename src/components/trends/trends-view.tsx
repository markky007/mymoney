"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client/api";
import { bangkokToday, formatMonth, monthOf } from "@/lib/domain/calendar";
import {
  totalKnown,
  HISTORY_START,
  type History,
  type HistoryMonth,
} from "@/lib/domain/history";
import { formatMoney } from "@/lib/domain/money";
import type { Category } from "@/lib/domain/models";
import { MonthBars, type BarItem } from "./month-bars";
import { EmptyState, Loading, Notice } from "../ui/controls";
import { Toolbar } from "../ui/presentation";
import { SnapshotForm } from "../snapshot-form";
const SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const short = (m: string) => SHORT[Number(m.slice(5, 7)) - 1];
const money = (v: number | null) => (v === null ? "N/A" : formatMoney(v));
const percent = (v: number | null) =>
  v === null
    ? "N/A"
    : `${(v * 100).toLocaleString("th-TH", { maximumFractionDigits: 2 })}%`;
function Delta({ v, good }: { v: number | null; good: "down" | "up" }) {
  return v === null ? (
    <span className="muted">N/A</span>
  ) : (
    <span className="delta" data-good={(good === "down" ? v <= 0 : v >= 0) ? "true" : "false"}>
      {v > 0 ? "▲" : v < 0 ? "▼" : "•"} {percent(Math.abs(v))}
    </span>
  );
}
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
    year = params.get("year") ? String(Math.max(2026, Number(params.get("year")))) : null,
    categoryId = params.get("categoryId") ?? "",
    portfolio = params.get("tab") === "portfolio";
  const endpoint = `/trends?${new URLSearchParams({ month, ...(year ? { year } : {}), ...(categoryId ? { categoryId } : {}) })}`;
  const [state, setState] = useState<{ url: string; data: History } | null>(
      null,
    ),
    [error, setError] = useState<{ url: string; message: string } | null>(null),
    [retry, setRetry] = useState(0),
    [picked, setPicked] = useState<{ url: string; month: string } | null>(null),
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
    rows = (data?.months ?? []).filter((row) => row.month >= HISTORY_START);
  const catName = categories.find((c) => c.id === categoryId)?.name ?? "ทุกหมวด";
  const hasData = (r: HistoryMonth) => (portfolio ? r.incomeSatang !== null || r.valueSatang !== null : r.actualSatang !== null || r.expenseSatang !== null);
  const latest = [...rows].reverse().find(hasData) ?? null;
  const current = rows.find((r) => r.month === (picked?.url === endpoint ? picked.month : latest?.month)) ?? latest;
  const pick = (month: string) => setPicked({ url: endpoint, month });
  const income = totalKnown(rows.map((r) => r.incomeSatang)),
    saving = totalKnown(rows.map((r) => r.savingSatang)),
    expense = totalKnown(rows.map((r) => r.expenseSatang));
  const known = rows.filter((r) => r.expenseSatang !== null);
  const avg = known.length && expense !== null ? Math.round(expense / known.length) : null;
  const peak = known.reduce<HistoryMonth | null>((m, r) => (m === null || (r.expenseSatang ?? 0) > (m.expenseSatang ?? 0) ? r : m), null);
  const budgeted = rows.filter((r) => r.budgetSatang && r.actualSatang !== null);
  const overCount = budgeted.filter((r) => (r.remainingSatang ?? 0) < 0).length;
  const savingRate = saving === null || !income ? null : saving / income;
  const period = rows.length === 1 ? formatMonth(rows[0].month) : rows.length ? `${formatMonth(rows[0].month)} – ${formatMonth(rows[rows.length - 1].month)}` : "";
  const filterSummary = `${year ? `ปี ${year}` : "12 เดือนล่าสุด"} · ${catName}`;
  const spendItems: BarItem[] = rows.map((r) => ({
    month: r.month, short: short(r.month), value: r.actualSatang, marker: r.budgetSatang,
    over: (r.remainingSatang ?? 0) < 0 && !!r.budgetSatang,
    caption: `${formatMonth(r.month)} ใช้จริง ${money(r.actualSatang)} งบ ${money(r.budgetSatang)}`,
  }));
  const saveItems: BarItem[] = rows.map((r) => ({
    month: r.month, short: short(r.month), value: r.savingsRate === null ? null : Math.max(0, r.savingsRate),
    caption: `${formatMonth(r.month)} อัตราเงินเก็บ ${percent(r.savingsRate)}`,
  }));
  return (
    <div className="trends-view">
      <div className="trends-controls">
        <div className="section-tabs" role="group" aria-label="มุมมองแนวโน้ม">
          <button aria-pressed={!portfolio} onClick={() => select("tab", "")}>การใช้จ่าย</button>
          <button aria-pressed={portfolio} onClick={() => select("tab", "portfolio")}>เงินเก็บและพอร์ต</button>
        </div>
        <details className="trends-filters">
          <summary><span>ตัวกรอง</span><span className="muted">{filterSummary}</span></summary>
          <Toolbar label="ตัวกรองแนวโน้ม">
            <label>
              ช่วงเวลา
              <select value={year ? "year" : "rolling"} onChange={(e) => select("year", e.target.value === "year" ? month.slice(0, 4) : "")}>
                <option value="rolling">ย้อนหลังสูงสุด 12 เดือน</option>
                <option value="year">เลือกตามปี</option>
              </select>
            </label>
            {year && (
              <label>
                ปี (ค.ศ.)
                <input type="number" min="2026" max="9999" key={year} defaultValue={year}
                  onBlur={(e) => { if (/^[1-9]\d{3}$/.test(e.target.value) && Number(e.target.value) >= 2026) select("year", e.target.value); }} />
              </label>
            )}
            <label>
              หมวดงบเทียบยอดจริง
              <select value={categoryId} onChange={(e) => select("categoryId", e.target.value)}>
                <option value="">ทุกหมวด (ใช้จ่าย + เก็บ/ลงทุน)</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}{c.archivedAt ? " (เก็บถาวร)" : ""}</option>
                ))}
              </select>
            </label>
          </Toolbar>
        </details>
        <p className="trends-start-note">เริ่มติดตามตั้งแต่ธันวาคม 2026 · ไม่แสดงเดือนก่อนหน้า</p>
      </div>
      {error?.url === endpoint ? (
        <Notice error>
          {error.message}
          <button onClick={reload}>ลองอีกครั้ง</button>
        </Notice>
      ) : !data ? (
        <Loading layout="charts" />
      ) : (
        <>
          {rows.some((r) => r.month >= monthOf(bangkokToday())) && (
            <Notice>
              เดือนปัจจุบันยังไม่สิ้นสุดและเดือนอนาคตยังไม่เริ่ม ยอดอาจเปลี่ยนแปลงได้ รายการประจำล่วงหน้ารวมในยอดจริงแล้ว ({money(totalKnown(rows.map((r) => r.futureRecurringSatang)))})
            </Notice>
          )}
          {!latest ? (
            <EmptyState title="ยังไม่มีข้อมูลในช่วงนี้">
              N/A หมายถึงยังไม่มีข้อมูล ไม่ใช่ยอดศูนย์ เลือกช่วงอื่นหรือเริ่มบันทึกในหน้าเดือน
            </EmptyState>
          ) : portfolio ? (
            <>
              <section className="surface trend-verdict" aria-label="สรุปเงินเก็บ">
                <p className="trend-kicker">{period}</p>
                <p className="trend-big" data-tone="positive">{percent(savingRate)}</p>
                <p className="trend-sentence">ของรายได้ถูกเก็บ/ลงทุน · เก็บ {money(saving)} จากรายได้ {money(income)}</p>
                <div className="progress saving" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.max(0, (savingRate ?? 0) * 100))}%` }} /></div>
              </section>
              <dl className="trend-stats">
                <div><dt>พอร์ตล่าสุด</dt><dd>{money([...rows].reverse().find((r) => r.valueSatang !== null)?.valueSatang ?? null)}</dd></div>
                <div><dt>เก็บเฉลี่ย/เดือน</dt><dd>{money(saving !== null && rows.filter((r) => r.savingSatang !== null).length ? Math.round(saving / rows.filter((r) => r.savingSatang !== null).length) : null)}</dd></div>
                <div><dt>เติบโตเดือนล่าสุด</dt><dd><Delta v={latest.adjustedGrowth} good="up" /></dd></div>
              </dl>
              <section className="surface">
                {rows.length >= 2 ? (
                  <MonthBars title="อัตราเงินเก็บรายเดือน (เก็บ ÷ รายได้)" items={saveItems} selected={current?.month ?? null} onSelect={pick} />
                ) : (
                  <p className="trend-hint">กราฟเปรียบเทียบรายเดือนจะแสดงเมื่อมีข้อมูลอย่างน้อย 2 เดือน</p>
                )}
                {current && (
                  <div className="month-readout" role="status">
                    <h2>{formatMonth(current.month)}</h2>
                    <dl>
                      <div><dt>เก็บ/ลงทุน</dt><dd>{money(current.savingSatang)}</dd></div>
                      <div><dt>รายได้</dt><dd>{money(current.incomeSatang)}</dd></div>
                      <div><dt>อัตราเงินเก็บ</dt><dd>{percent(current.savingsRate)}</dd></div>
                      <div><dt>มูลค่าพอร์ต</dt><dd>{money(current.valueSatang)}</dd></div>
                      <div><dt>เติบโต (หักเงินเก็บ)</dt><dd><Delta v={current.adjustedGrowth} good="up" /></dd></div>
                    </dl>
                  </div>
                )}
              </section>
            </>
          ) : (
            <>
              {current && (() => {
                const left = current.remainingSatang ?? null, over = left !== null && left < 0 && !!current.budgetSatang;
                const used = current.budgetSatang ? (current.actualSatang ?? 0) / current.budgetSatang : null;
                return (
                  <section className="surface trend-verdict" data-over={over ? "true" : undefined} aria-label="สรุปการใช้จ่าย">
                    <p className="trend-kicker">{formatMonth(current.month)} · {catName}</p>
                    <p className="trend-big">{money(current.actualSatang)}</p>
                    <p className="trend-sentence">
                      {current.budgetSatang
                        ? over ? `เกินงบ ${money(Math.abs(left!))} (งบ ${money(current.budgetSatang)})` : `ใช้ไป ${percent(used)} ของงบ · เหลือ ${money(left)}`
                        : "ยังไม่ได้ตั้งงบในเดือนนี้"}
                    </p>
                    <div className={`progress${over ? " over" : ""}`} aria-hidden="true"><i style={{ width: `${Math.min(100, (used ?? 0) * 100)}%` }} /></div>
                    <p className="trend-compare">เทียบเดือนก่อน <Delta v={current.mom} good="down" /></p>
                  </section>
                );
              })()}
              <dl className="trend-stats">
                <div><dt>เฉลี่ย/เดือน</dt><dd>{money(avg)}</dd></div>
                <div><dt>สูงสุด</dt><dd>{peak ? `${short(peak.month)} · ${money(peak.expenseSatang)}` : "N/A"}</dd></div>
                <div><dt>เดือนที่เกินงบ</dt><dd>{budgeted.length ? `${overCount} / ${budgeted.length}` : "N/A"}</dd></div>
              </dl>
              <section className="surface">
                {rows.length >= 2 ? (
                  <>
                    <MonthBars title="ใช้จริงเทียบงบรายเดือน" items={spendItems} selected={current?.month ?? null} onSelect={pick} markerLabel="งบ" />
                    <p className="trend-hint">แตะแท่งเพื่อดูรายละเอียดเดือนนั้น</p>
                  </>
                ) : (
                  <p className="trend-hint">กราฟเปรียบเทียบรายเดือนจะแสดงเมื่อมีข้อมูลอย่างน้อย 2 เดือน</p>
                )}
              </section>
            </>
          )}
          <details className="surface">
            <summary>ดูตัวเลขทุกเดือน</summary>
            <ul className="month-list">
              {rows.map((r) => {
                const over = !portfolio && (r.remainingSatang ?? 0) < 0 && !!r.budgetSatang;
                return (
                  <li key={r.month}>
                    <span>{formatMonth(r.month)}</span>
                    {portfolio ? (
                      <span>เก็บ {money(r.savingSatang)} · {percent(r.savingsRate)} · พอร์ต {money(r.valueSatang)}</span>
                    ) : (
                      <span>ใช้ {money(r.actualSatang)} / งบ {money(r.budgetSatang)} {over && <b className="negative">เกินงบ</b>}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </details>
          <details className="surface">
            <summary>สูตรและข้อจำกัดของตัวเลข</summary>
            <p>ใช้จ่าย = ยอดใช้จ่ายไม่รวมเงินเก็บ · เงินเก็บ = ยอดเก็บ/ลงทุนที่บันทึก · รายได้ = เงินเดือน + รายได้เสริม · มูลค่าพอร์ต = ยอดที่บันทึกไว้สิ้นเดือน</p>
            <p>เทียบเดือนก่อน = (ใช้จ่ายเดือนนี้ − เดือนก่อน) ÷ เดือนก่อน · อัตราเงินเก็บ = เงินเก็บ ÷ รายได้ · ทั้งช่วง = รวมเงินเก็บ ÷ รวมรายได้</p>
            <p>เติบโต (หักเงินเก็บ) = (พอร์ตเดือนนี้ − พอร์ตเดือนก่อน − เงินเก็บเดือนนี้) ÷ พอร์ตเดือนก่อน</p>
            <p>N/A หมายถึงไม่มีข้อมูลหรือเดือนก่อนเป็นศูนย์ จึงคำนวณไม่ได้ และจะไม่ข้ามเดือนที่ไม่ได้บันทึกพอร์ต ตัวเลขเติบโตไม่ใช่ผลตอบแทนการลงทุนที่แม่นยำ เพราะไม่ปรับเงินถอนและเวลาที่เติมเงิน หมวดที่เลือกมีผลเฉพาะงบเทียบยอดจริง</p>
          </details>
        </>
      )}
      <SnapshotForm
        key={month}
        month={month}
        onDirty={onDirty}
        onSaved={reload}
      />
    </div>
  );
}
