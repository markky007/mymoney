"use client";
import { useEffect, useState } from "react";
import { api, decimal } from "@/lib/client/api";
import type { Category } from "@/lib/domain/models";
import { clampDay, formatDate, formatMonth, monthOf, bangkokToday } from "@/lib/domain/calendar";
import { parseMoney, formatMoney } from "@/lib/domain/money";
import { SectionHead } from "./ui/presentation";
import { DiscardDialog, EmptyState, Form, Loading, Modal, MoneyInput, Notice, useExit, useMutation } from "./ui/controls";
import { useDesktop } from "./ui/use-desktop";
type Template = {
  id: string;
  category_id: string;
  amount_satang: number;
  day_of_month: number;
  note: string;
  active: number;
  effective_month: string;
};
export function RecurringPanel({
  categories,
  onDirty,
}: {
  categories: Category[];
  onDirty: (dirty: boolean) => void;
}) {
  const [templates, setTemplates] = useState<Template[] | null>(null),
    [error, setError] = useState("");
  const [editing, setEditing] = useState<Template | "new" | null>(null),
    [category, setCategory] = useState(""),
    [amount, setAmount] = useState(""),
    [day, setDay] = useState("1"),
    [note, setNote] = useState(""),
    [active, setActive] = useState(true);
  const [reload, setReload] = useState(0),
    mutation = useMutation(),
    desktop = useDesktop(),
    { closing, exit, reset } = useExit();
  useEffect(() => {
    const controller = new AbortController();
    void api<Template[]>("/recurring", { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setTemplates(data);
          setError("");
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, [reload]);
  function edit(template: Template | "new") {
    setEditing(template);
    setCategory(template === "new" ? "" : template.category_id);
    setAmount(template === "new" ? "" : decimal(template.amount_satang));
    setDay(template === "new" ? "1" : String(template.day_of_month));
    setNote(template === "new" ? "" : template.note);
    setActive(template === "new" || !!template.active);
    mutation.setError("");
  }
  const [discarding, setDiscarding] = useState(false);
  function pristine() {
    if (editing === "new")
      return !category && !amount && day === "1" && !note && active;
    return (
      !!editing &&
      category === editing.category_id &&
      amount === decimal(editing.amount_satang) &&
      day === String(editing.day_of_month) &&
      note === editing.note &&
      active === !!editing.active
    );
  }
  function dropEditor() {
    setEditing(null);
    onDirty(false);
  }
  // Phones edit in a sheet that slides away first; desktop edits inline.
  function finishEditing() {
    if (desktop) dropEditor();
    else exit();
  }
  function close() {
    if (pristine()) finishEditing();
    else setDiscarding(true);
  }
  const month = monthOf(bangkokToday()),
    year = Number(month.slice(0, 4)),
    number = Number(month.slice(5));
  const effective =
    number === 12
      ? `${year + 1}-01`
      : `${year}-${String(number + 1).padStart(2, "0")}`;
  return (
    <section className="surface recurring-panel">
      <SectionHead title="รายการประจำ" description={<>สร้างล่วงหน้าทั้งเดือนและรวมในยอดจริง การเพิ่ม แก้ หรือเปิด/ปิดมีผลเดือนถัดไป ({formatMonth(effective)}) รายการที่สร้างแล้วคงเดิม ลบรายการจริงแล้วจะไม่สร้างกลับ</>} action={!(editing && desktop) && <button onClick={() => edit("new")}>เพิ่มรายการประจำ</button>} />
      {error && (
        <Notice error>
          {error}
          <button onClick={() => setReload(reload + 1)}>ลองอีกครั้ง</button>
        </Notice>
      )}
      {!templates && !error && <Loading layout="recurring" />}
      {templates?.length === 0 && !(editing && desktop) && <EmptyState title="ยังไม่มีรายการประจำ" />}
      {!(editing && desktop) &&
        templates?.map((template) => (
          <article className="entry" key={template.id} onClick={(event) => { if (!(event.target as HTMLElement).closest("button")) edit(template); }}>
            <div className="entry-info"><strong>{categories.find((c) => c.id === template.category_id)?.name}</strong></div>
            <strong className="amount">{formatMoney(template.amount_satang)} บาท</strong>
            <div className="entry-meta">
              <span className="muted">
                วันที่ {template.day_of_month} ·{" "}
                {template.active ? "เปิด" : "ปิด"} · เริ่มใช้{" "}
                {formatMonth(template.effective_month)}
              </span>
            </div>
            <div className="entry-actions"><button onClick={() => edit(template)}>แก้ไขรายการประจำ</button></div>
          </article>
        ))}
      {editing && (() => {
        const editor = (
        <Form className="recurring-editor"
          submit={() =>
            mutation.run(
              editing === "new" ? "/recurring" : `/recurring/${editing.id}`,
              editing === "new" ? "POST" : "PUT",
              {
                categoryId: category,
                amountSatang: parseMoney(amount, false),
                dayOfMonth: Number(day),
                note,
                active,
              },
              async () => {
                finishEditing();
                setReload(reload + 1);
              },
            )
          }
        >
          <fieldset disabled={mutation.pending} onChange={() => onDirty(true)}>
            <label>
              หมวด
              <select
                required
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">เลือกหมวด</option>
                {categories
                  .filter((c) => !c.archivedAt)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ·{" "}
                      {c.kind === "saving" ? "เก็บ/ลงทุน" : "ใช้จ่าย"}
                    </option>
                  ))}
              </select>
            </label>
            <MoneyInput
              label="จำนวนเงิน (บาท)"
              value={amount}
              onChange={(value) => {
                setAmount(value);
                onDirty(true);
              }}
            />
            <label>
              วันที่ของเดือน
              <input
                type="number"
                min="1"
                max="31"
                required
                value={day}
                onChange={(event) => setDay(event.target.value)}
              />
            </label>
            <p className="muted">
              {Number(day) >= 1 &&
              Number(day) <= 31 &&
              Number.isInteger(Number(day))
                ? `ครั้งถัดไป ${formatDate(clampDay(effective, Number(day)))} · เดือนที่มีวันไม่ถึงจะใช้วันสุดท้าย`
                : "เลือกวันที่ 1–31"}
            </p>
            <label>
              โน้ต
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={active}
                onChange={(event) => setActive(event.target.checked)}
              />{" "}
              เปิดใช้งานตั้งแต่เดือนถัดไป
            </label>
          </fieldset>
          {mutation.error && <Notice error>{mutation.error}</Notice>}
          <div className="actions">
            <button type="button" disabled={mutation.pending} onClick={close}>
              ยกเลิก
            </button>
            <button className="primary" disabled={mutation.pending}>
              {mutation.pending ? "กำลังบันทึก…" : "บันทึกรายการประจำ"}
            </button>
          </div>
        </Form>
        );
        return desktop ? editor : (
          <Modal title={editing === "new" ? "เพิ่มรายการประจำ" : "แก้ไขรายการประจำ"} panel closing={closing} pending={mutation.pending} onClose={close}
            onExited={() => { dropEditor(); reset(); }}>
            {editor}
          </Modal>
        );
      })()}
      {discarding && (
        <DiscardDialog
          onClose={() => setDiscarding(false)}
          onDiscard={() => {
            setDiscarding(false);
            finishEditing();
          }}
        />
      )}
    </section>
  );
}
