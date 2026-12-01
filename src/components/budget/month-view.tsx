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
import { TransactionList } from "../transactions/transaction-list";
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
    <>
      <div className="actions">
        <button onClick={() => navigate(`/trends?month=${data.month}`)}>
          บันทึกมูลค่าพอร์ตสิ้นเดือน
        </button>
      </div>
      {!!data.futureRecurringCount && (
        <Notice>
          ยอดจริงรวมรายการประจำในอนาคต {data.futureRecurringCount} รายการ ·{" "}
          {formatMoney(data.futureRecurringSatang ?? 0)} บาท
        </Notice>
      )}
      <section className="metrics" aria-label="สรุปเดือน">
        <div>
          <span>ใช้จ่ายแล้ว</span>
          <strong>{formatMoney(data.expenseSatang)}</strong>
        </div>
        <div>
          <span>
            {data.expenseRemainingSatang < 0
              ? "รายจ่ายเกินงบ"
              : "งบรายจ่ายเหลือ"}
          </span>
          <strong className={data.expenseRemainingSatang < 0 ? "negative" : ""}>
            {formatMoney(Math.abs(data.expenseRemainingSatang))}
          </strong>
        </div>
        <div>
          <span>เก็บ / ลงทุนแล้ว</span>
          <strong className="positive">{formatMoney(data.savingSatang)}</strong>
        </div>
      </section>
      <section className="income-strip">
        <div>
          <span className="muted">เงินเดือน</span>
          <strong>{formatMoney(data.salarySatang ?? 0)}</strong>
          <button
            onClick={() => {
              setSalary(decimal(data.salarySatang ?? 0));
              setSalaryOpen(true);
              mutation.setError("");
            }}
          >
            แก้เงินเดือน
          </button>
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
      </section>
      <section className="surface">
        <div className="section-head">
          <div>
            <h2>งบของเดือนนี้</h2>
            <p className="muted">เงินเดือน − งบทุกหมวด · รายได้เสริมแสดงแยก</p>
          </div>
          <button
            onClick={() => {
              setDraft(
                Object.fromEntries(
                  data.rows.map((row) => [
                    row.categoryId,
                    decimal(row.budgetSatang),
                  ]),
                ),
              );
              setEditor(true);
              mutation.setError("");
            }}
          >
            ตั้งงบเดือนนี้
          </button>
        </div>
        {editor && desktop && (
          <section aria-label="แก้ไขงบเดือนนี้">{budgetForm}</section>
        )}
        {data.budgetSatang === 0 && data.rows.length > 0 && (
          <Notice>ยังไม่ได้ตั้งงบเดือนนี้ บันทึกรายการได้ตามปกติ</Notice>
        )}
        {data.rows.length === 0 && (
          <EmptyState title="เริ่มจากหมวดงบที่คุณใช้จริง">
            <button onClick={() => navigate("/settings?section=categories")}>
              เพิ่มหมวด
            </button>
          </EmptyState>
        )}
        {!(editor && desktop) &&
          (["expense", "saving"] as const).map((kind) => (
            <div className="budget-section" key={kind}>
              <h3>{kind === "expense" ? "ใช้จ่าย" : "เก็บ / ลงทุน"}</h3>
              <div className="budget-head">
                <span>หมวด</span>
                <span>บันทึกแล้ว / งบ</span>
                <span>สถานะ</span>
              </div>
              {data.rows
                .filter((row) => row.kind === kind)
                .map((row) => (
                  <div className="budget-row" key={row.categoryId}>
                    <button
                      className="category-link"
                      onClick={() =>
                        navigate(
                          `/transactions?month=${data.month}&kind=${kind}&categoryId=${row.categoryId}`,
                        )
                      }
                    >
                      {row.name}
                      {row.archivedAt && <small>เก็บถาวร</small>}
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
            </div>
          ))}
      </section>
      <section className="surface">
        <div className="section-head">
          <h2>รายการล่าสุด</h2>
          <button onClick={() => navigate(`/transactions?month=${data.month}`)}>
            ดูรายการทั้งหมด
          </button>
        </div>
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
    </>
  );
}
