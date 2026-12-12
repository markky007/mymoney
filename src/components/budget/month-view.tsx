"use client";
import { useState, useSyncExternalStore, type CSSProperties } from "react";
import type { Summary, Entry } from "@/lib/domain/models";
import { decimal } from "@/lib/client/api";
import { formatMoney, parseMoney } from "@/lib/domain/money";
import { formatMonth } from "@/lib/domain/calendar";
import {
  DiscardDialog,
  EmptyState,
  FieldError,
  Form,
  Modal,
  MoneyInput,
  Notice,
  useMutation,
} from "../ui/controls";
import { SectionHead } from "../ui/presentation";
import { TransactionList } from "../transactions/transaction-list";
import { ExpenseCategoryIcon } from "./expense-category-icon";
import { MonthHero } from "./month-hero";
const desktopQuery = "(min-width: 1024px)";
function subscribeDesktop(change: () => void) {
  const query = window.matchMedia(desktopQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}
export function MonthView({
  data,
  notify,
  refresh,
  editEntry,
  onDirty,
  navigate,
}: {
  data: Summary;
  notify: (text: string) => void;
  refresh: () => Promise<void>;
  editEntry: (entry: Entry) => void;
  onDirty: (dirty: boolean) => void;
  navigate: (path: string) => void;
}) {
  const [editor, setEditor] = useState(false),
    [salaryOpen, setSalaryOpen] = useState(false);
  const [changed, setChanged] = useState(false),
    [discarding, setDiscarding] = useState(false),
    [quick, setQuick] = useState<{ id: string; value: string } | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({}),
    [salary, setSalary] = useState("");
  const mutation = useMutation();
  const desktop = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(desktopQuery).matches,
    () => false,
  );
  let total: number | null = 0;
  try {
    total = Object.values(draft).reduce(
      (sum, value) => sum + parseMoney(value),
      0,
    );
  } catch {
    total = null;
  }
  function finish() {
    setEditor(false);
    setSalaryOpen(false);
    setQuick(null);
    setChanged(false);
    onDirty(false);
  }
  function mark() {
    setChanged(true);
    onDirty(true);
  }
  function close() {
    if (changed) setDiscarding(true);
    else finish();
  }
  const quickRow = quick ? data.rows.find((row) => row.categoryId === quick.id) : undefined;
  const budgetForm = (
    <>
      <p className="muted">
        คัดงบจากเดือนก่อนปฏิทิน หากไม่มีเริ่มที่ 0 · ไม่มีการยกยอดคงเหลือ
      </p>
      <Form
        submit={async () => {
          const rows = data.rows.map((row) => {
            try {
              return {
                categoryId: row.categoryId,
                amountSatang: parseMoney(draft[row.categoryId] ?? "0"),
              };
            } catch (error) {
              throw new FieldError(row.categoryId, (error as Error).message);
            }
          });
          await mutation.run(
            `/months/${data.month}/budgets`,
            "PUT",
            { rows },
            async () => {
              finish();
              notify("บันทึกงบเดือนนี้แล้ว");
              await refresh();
            },
          );
        }}
      >
        <fieldset disabled={mutation.pending}>
          {data.rows.map((row) => (
            <MoneyInput
              key={row.categoryId}
              name={row.categoryId}
              label={`${row.name} (${row.kind === "saving" ? "เก็บ/ลงทุน" : "ใช้จ่าย"})`}
              value={draft[row.categoryId] ?? "0"}
              onChange={(value) => {
                setDraft({ ...draft, [row.categoryId]: value });
                mark();
              }}
            />
          ))}
        </fieldset>
        {mutation.error && <Notice error>{mutation.error}</Notice>}
        <div className="actions budget-actions">
          <AllocationMeter total={total} salary={data.salarySatang ?? 0} />
          <button type="button" onClick={close} disabled={mutation.pending}>
            ยกเลิก
          </button>
          <button className="primary" disabled={mutation.pending}>
            {mutation.pending ? "กำลังบันทึก…" : "บันทึกงบ"}
          </button>
        </div>
      </Form>
    </>
  );
  return (
    <div className="month-overview">
      <MonthHero data={data} navigate={navigate} editSalary={() => {
        setSalary(decimal(data.salarySatang ?? 0));
        setChanged(false);
        setSalaryOpen(true);
        mutation.setError("");
      }} />
      <section className="budget-overview" aria-label="งบของเดือนนี้">
        <SectionHead title="งบของเดือนนี้" description={`จัดสรรจากเงินเดือน · ${(data.unallocatedSatang ?? 0) < 0 ? "จัดสรรเกิน" : "ยังไม่จัดสรร"} ${formatMoney(Math.abs(data.unallocatedSatang ?? 0))} · รายได้เสริมแยกจากงบ`} action={
          <button onClick={() => {
            setDraft(Object.fromEntries(data.rows.map((row) => [row.categoryId, decimal(row.budgetSatang)])));
            setChanged(false); setEditor(true); mutation.setError("");
          }}>ตั้งงบเดือนนี้</button>
        } />
        {editor && desktop && <section className="surface budget-editor" aria-label="แก้ไขงบเดือนนี้">{budgetForm}</section>}
        {data.budgetSatang === 0 && data.rows.length > 0 && <Notice>ยังไม่ได้ตั้งงบเดือนนี้ บันทึกรายการได้ตามปกติ</Notice>}
        {data.rows.length === 0 ? (
          <div className="surface"><EmptyState title="เริ่มจากหมวดงบที่คุณใช้จริง">
            <button onClick={() => navigate("/settings?section=categories")}>เพิ่มหมวด</button>
          </EmptyState></div>
        ) : !(editor && desktop) && (
          <div className="budget-grid">
            {(["expense", "saving"] as const).map((kind) => (
              <section className={`surface budget-panel budget-${kind}`} key={kind}>
                <SectionHead title={kind === "expense" ? "ใช้จ่าย" : "เก็บ / ลงทุน"}
                  description={kind === "expense" ? "ยอดที่บันทึกเทียบกับงบรายจ่าย" : "ยอดเก็บและลงทุนเทียบกับแผน"} />
                {data.rows.some((row) => row.kind === kind) ? <>
                  <div className="budget-head"><span>หมวด</span><span>บันทึกแล้ว / งบ</span><span>สถานะ</span></div>
                  {data.rows.filter((row) => row.kind === kind).map((row) => (
                    <div className="budget-row" key={row.categoryId}>
                      <button
                        className="category-link"
                        onClick={() =>
                          navigate(
                            `/transactions?month=${data.month}&kind=${kind}&categoryId=${row.categoryId}`,
                          )
                        }
                      >
                        {kind === "expense" && <ExpenseCategoryIcon name={row.name} />}
                        <span>{row.name}
                          {row.archivedAt && <small>เก็บถาวร</small>}
                        </span>
                      </button>
                      <div className="budget-amount">
                        <strong className="budget-actual">{formatMoney(row.actualSatang)}</strong>
                        <button
                          type="button"
                          className="budget-plan budget-plan-edit"
                          aria-label={`แก้งบ ${row.name}`}
                          onClick={() => {
                            mutation.setError("");
                            setChanged(false);
                            setQuick({ id: row.categoryId, value: decimal(row.budgetSatang) });
                          }}
                        >
                          จากงบ {formatMoney(row.budgetSatang)}
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15v5Z" /></svg>
                        </button>
                        <div
                          className={`progress ${kind === "saving" ? "saving" : row.remainingSatang < 0 ? "over" : ""}`}
                          role="img"
                          aria-label={
                            row.percentage === null
                              ? "ยังไม่ตั้งงบ"
                              : `${row.percentage.toFixed(0)}% ของงบ`
                          }
                        >
                          <i
                            style={{
                              "--p": Math.min(100, row.percentage ?? (row.actualSatang ? 100 : 0)) / 100,
                            } as CSSProperties}
                          />
                        </div>
                      </div>
                      <span
                        className={
                          kind === "saving"
                            ? "positive"
                            : row.remainingSatang < 0
                              ? "negative"
                              : "muted"
                        }
                      >
                        {kind === "saving"
                          ? row.remainingSatang <= 0 && row.actualSatang > 0
                            ? "ถึงแผนแล้ว"
                            : "เหลือตามแผน"
                          : row.remainingSatang < 0
                            ? "เกินงบ"
                            : "เหลือ"}
                        <strong>
                          {formatMoney(Math.abs(row.remainingSatang))}
                        </strong>
                      </span>
                    </div>
                  ))}
                </> : <EmptyState title={kind === "expense" ? "ยังไม่มีหมวดใช้จ่าย" : "ยังไม่มีหมวดเก็บ / ลงทุน"}>
                  <button onClick={() => navigate("/settings?section=categories")}>เพิ่มหมวด</button>
                </EmptyState>}
                {kind === "saving" && <div className="portfolio-link">
                  <p className="muted">ติดตามมูลค่าพอร์ตจากยอดรวมสิ้นเดือน</p>
                  <button onClick={() => navigate(`/trends?month=${data.month}&tab=portfolio`)}>บันทึกมูลค่าพอร์ตสิ้นเดือน</button>
                </div>}
              </section>
            ))}
          </div>
        )}
      </section>
      <section className="surface recent-card">
        <SectionHead title="รายการล่าสุด" action={<button onClick={() => navigate(`/transactions?month=${data.month}`)}>ดูรายการทั้งหมด</button>} />
        {data.recent.length ? (
          <TransactionList
            entries={data.recent}
            edit={editEntry}
            refresh={refresh}
            notify={notify}
          />
        ) : (
          <EmptyState title="ยังไม่มีรายการในเดือนนี้">
            กดเพิ่มรายการเพื่อเริ่มบันทึก
          </EmptyState>
        )}
      </section>

      {editor && !desktop && (
        <Modal
          title="ตั้งงบเดือนนี้"
          onClose={close}
          panel
          pending={mutation.pending}
        >
          {budgetForm}
        </Modal>
      )}
      {quick && quickRow && (
        <Modal title={`งบ ${quickRow.name}`} onClose={close} pending={mutation.pending}>
          <Form
            submit={() => {
              const amountSatang = parseMoney(quick.value);
              return mutation.run(
                `/months/${data.month}/budgets`,
                "PUT",
                { rows: data.rows.map((row) => ({ categoryId: row.categoryId, amountSatang: row.categoryId === quick.id ? amountSatang : row.budgetSatang })) },
                async () => {
                  finish();
                  notify(`บันทึกงบ ${quickRow.name} แล้ว`);
                  await refresh();
                },
              );
            }}
          >
            <p className="muted">
              ใช้ไปแล้ว {formatMoney(quickRow.actualSatang)} · เฉพาะเดือน {formatMonth(data.month)}
            </p>
            <MoneyInput
              initialFocus
              label="งบเดือนนี้ (บาท)"
              value={quick.value}
              onChange={(value) => {
                setQuick({ id: quick.id, value });
                mark();
              }}
              disabled={mutation.pending}
            />
            {mutation.error && <Notice error>{mutation.error}</Notice>}
            <div className="actions">
              <button type="button" onClick={close} disabled={mutation.pending}>
                ยกเลิก
              </button>
              <button className="primary" disabled={mutation.pending}>
                {mutation.pending ? "กำลังบันทึก…" : "บันทึกงบหมวดนี้"}
              </button>
            </div>
          </Form>
        </Modal>
      )}
      {salaryOpen && (
        <Modal
          title="เงินเดือนของเดือนนี้"
          onClose={close}
          pending={mutation.pending}
        >
          <Form
            submit={() =>
              mutation.run(
                `/months/${data.month}/salary`,
                "PUT",
                { amountSatang: parseMoney(salary) },
                async () => {
                  finish();
                  notify("บันทึกเงินเดือนแล้ว");
                  await refresh();
                },
              )
            }
          >
            <p>
              แก้เฉพาะเดือน {formatMonth(data.month)} เงินเดือนตั้งต้นในหน้าตั้งค่าจะคงเดิม
            </p>
            <MoneyInput
              initialFocus
              value={salary}
              onChange={(value) => {
                setSalary(value);
                mark();
              }}
              disabled={mutation.pending}
            />
            {mutation.error && <Notice error>{mutation.error}</Notice>}
            <div className="actions">
              <button className="primary" disabled={mutation.pending}>
                บันทึกเงินเดือน
              </button>
            </div>
          </Form>
        </Modal>
      )}
      {discarding && (
        <DiscardDialog
          onClose={() => setDiscarding(false)}
          onDiscard={() => {
            setDiscarding(false);
            finish();
          }}
        />
      )}
    </div>
  );
}

function AllocationMeter({ total, salary }: { total: number | null; salary: number }) {
  if (total === null) return <div className="budget-meter" role="status">กรุณาตรวจจำนวนเงินในทุกช่อง</div>;
  const over = total > salary;
  const ratio = salary > 0 ? Math.min(1, total / salary) : total > 0 ? 1 : 0;
  return (
    <div className="budget-meter" data-over={over ? "true" : undefined} role="status">
      <div className="budget-meter-text">
        <strong>จัดสรร {formatMoney(total)}</strong>
        <span>
          {over
            ? `จัดสรรเกินเงินเดือน ${formatMoney(total - salary)} คุณยังบันทึกงบนี้ได้`
            : `ยังไม่จัดสรร ${formatMoney(salary - total)}`}
        </span>
      </div>
      <div className={`progress${over ? " over" : ""}`} aria-hidden="true">
        <i style={{ "--p": ratio } as CSSProperties} />
      </div>
    </div>
  );
}
