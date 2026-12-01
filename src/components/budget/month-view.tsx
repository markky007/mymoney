"use client";
import { useState, useSyncExternalStore } from "react";
import type { Summary, Entry } from "@/lib/domain/models";
import { decimal } from "@/lib/client/api";
import { formatMoney, parseMoney } from "@/lib/domain/money";
import {
  EmptyState,
  FieldError,
  Form,
  Modal,
  MoneyInput,
  Notice,
  useMutation,
} from "../ui/controls";
import { MetricCard, SectionHead } from "../ui/presentation";
import { TransactionList } from "../transactions/transaction-list";
import { ExpenseCategoryIcon } from "./expense-category-icon";
const desktopQuery = "(min-width: 1024px)";
function subscribeDesktop(change: () => void) {
  const query = window.matchMedia(desktopQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}
export function MonthView({
  data,
  refresh,
  editEntry,
  onDirty,
  navigate,
}: {
  data: Summary;
  refresh: () => Promise<void>;
  editEntry: (entry: Entry) => void;
  onDirty: (dirty: boolean) => void;
  navigate: (path: string) => void;
}) {
  const [editor, setEditor] = useState(false),
    [salaryOpen, setSalaryOpen] = useState(false);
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
  function close() {
    if (window.confirm("ต้องการทิ้งการแก้ไขที่ยังไม่บันทึกหรือไม่?")) {
      setEditor(false);
      setSalaryOpen(false);
      onDirty(false);
    }
  }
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
              onDirty(false);
              setEditor(false);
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
                onDirty(true);
              }}
            />
          ))}
        </fieldset>
        <Notice>
          {total === null ? (
            "กรุณาตรวจจำนวนเงินในทุกช่อง"
          ) : (
            <>
              จัดสรร {formatMoney(total)} ·{" "}
              {(data.salarySatang ?? 0) - total < 0
                ? `จัดสรรเกินเงินเดือน ${formatMoney(total - (data.salarySatang ?? 0))} คุณยังบันทึกงบนี้ได้`
                : `ยังไม่จัดสรร ${formatMoney((data.salarySatang ?? 0) - total)}`}
            </>
          )}
        </Notice>
        {mutation.error && <Notice error>{mutation.error}</Notice>}
        <div className="actions">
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
      {!!data.futureRecurringCount && (
        <Notice>
          ยอดจริงรวมรายการประจำในอนาคต {data.futureRecurringCount} รายการ ·{" "}
          {formatMoney(data.futureRecurringSatang ?? 0)} บาท
        </Notice>
      )}
      <section className="metrics" aria-label="สรุปเดือน">
        <MetricCard label={data.expenseRemainingSatang < 0 ? "รายจ่ายเกินงบ" : "งบรายจ่ายเหลือ"}
          value={formatMoney(Math.abs(data.expenseRemainingSatang))}
          detail="เงินเดือนหักใช้จ่ายและเก็บ / ลงทุนที่บันทึกแล้ว"
          tone={data.expenseRemainingSatang < 0 ? "over" : "featured"} />
        <MetricCard label="ใช้จ่ายแล้ว" value={formatMoney(data.expenseSatang)} detail="ยอดรายจ่ายที่บันทึกในเดือนนี้" />
        <MetricCard label="เก็บ / ลงทุนแล้ว" value={formatMoney(data.savingSatang)} detail="ยอดที่บันทึกเข้าหมวดเก็บและลงทุน" tone="positive" />
      </section>
      <section className="surface income-card" aria-label="รายได้และการจัดสรร">
        <SectionHead title="รายได้และการจัดสรร" description="งบแต่ละหมวดจัดสรรจากเงินเดือน · รายได้เสริมแสดงแยกจากงบ" action={<button
              onClick={() => {
                setSalary(decimal(data.salarySatang ?? 0));
                setSalaryOpen(true);
                mutation.setError("");
              }}
            >
              แก้เงินเดือน
            </button>} />
          <div className="income-strip">
          <div>
            <span className="muted">เงินเดือน</span>
            <strong>{formatMoney(data.salarySatang ?? 0)}</strong>

          </div>
          <div>
            <span className="muted">รายได้เสริม</span>
            <strong>{formatMoney(data.extraSatang)}</strong>
          </div>
          <div>
            <span className="muted">ยังไม่จัดสรรจากเงินเดือน</span>
            <strong
              className={(data.unallocatedSatang ?? 0) < 0 ? "warning" : ""}
            >
              {formatMoney(data.unallocatedSatang ?? 0)}
            </strong>
          </div>
          </div>
      </section>
      <section className="budget-overview" aria-label="งบของเดือนนี้">
        <SectionHead title="งบของเดือนนี้" description="แยกเงินใช้จ่ายและเงินเก็บ ติดตามได้ในที่เดียว" action={
          <button onClick={() => {
            setDraft(Object.fromEntries(data.rows.map((row) => [row.categoryId, decimal(row.budgetSatang)])));
            setEditor(true); mutation.setError("");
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
                        <span>
                          {formatMoney(row.actualSatang)} /{" "}
                          {formatMoney(row.budgetSatang)}
                        </span>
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
                              width: `${Math.min(100, row.percentage ?? (row.actualSatang ? 100 : 0))}%`,
                            }}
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
                  onDirty(false);
                  setSalaryOpen(false);
                  await refresh();
                },
              )
            }
          >
            <p>
              แก้เฉพาะเดือน {data.month} เงินเดือนตั้งต้นในหน้าตั้งค่าจะคงเดิม
            </p>
            <MoneyInput
              value={salary}
              onChange={(value) => {
                setSalary(value);
                onDirty(true);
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
    </div>
  );
}
