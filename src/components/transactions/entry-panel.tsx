"use client";
import { useState } from "react";
import type { Category, Entry } from "@/lib/domain/models";
import { defaultDate, monthOf, parseDate } from "@/lib/domain/calendar";
import { parseMoney } from "@/lib/domain/money";
import { decimal, api } from "@/lib/client/api";
import {
  CategorySelect,
  DateField,
  FieldError,
  FieldMessage,
  Form,
  Modal,
  MoneyInput,
  Notice,
  useMutation,
} from "../ui/controls";

export function EntryPanel({
  entry,
  month,
  categories,
  onClose,
  onSaved,
  onDirty,
}: {
  entry?: Entry;
  month: string;
  categories: Category[];
  onClose: () => void;
  onSaved: () => Promise<void>;
  onDirty: (dirty: boolean) => void;
}) {
  const [kind, setKind] = useState(
    entry?.type === "income" ? "extra" : (entry?.kind ?? "expense"),
  );
  const [amount, setAmount] = useState(
    entry ? decimal(entry.amountSatang) : "",
  );
  const [date, setDate] = useState(entry?.occurredOn ?? defaultDate(month));
  const [categoryId, setCategoryId] = useState(entry?.categoryId ?? ""),
    [note, setNote] = useState(entry?.note ?? "");
  const [changed, setChanged] = useState(false),
    [categoryNotice, setCategoryNotice] = useState(false);
  const mutation = useMutation();
  function dirty() {
    setChanged(true);
    onDirty(true);
  }
  function close() {
    if (
      !changed ||
      window.confirm("ยังไม่ได้บันทึก ต้องการทิ้งข้อมูลที่กรอกหรือไม่?")
    ) {
      onDirty(false);
      onClose();
    }
  }
  return (
    <Modal
      title={entry ? "แก้ไขรายการ" : "เพิ่มรายการ"}
      onClose={close}
      panel
      pending={mutation.pending}
    >
      {entry?.recurringTemplateId && (
        <Notice>แก้เฉพาะรายการนี้ ไม่เปลี่ยนรายการประจำหรือเดือนอื่น</Notice>
      )}
      <p className="muted">{month} · บันทึกตามวันที่ของรายการ</p>
      <Form
        submit={async () => {
          const amountSatang = parseMoney(amount, false);
          parseDate(date);
          const destination = monthOf(date);
          if (kind !== "extra" && !categoryId)
            throw new FieldError("categoryId", "กรุณาเลือกหมวด");
          if ([...note].length > 500)
            throw new FieldError("note", "โน้ตไม่เกิน 500 ตัวอักษร");
          if (
            destination !== month &&
            !window.confirm(
              `รายการนี้จะอยู่ในเดือน ${destination} ต้องการบันทึกต่อหรือไม่?`,
            )
          )
            return;
          // Month preparation is a separate, explicit mutation after cross-month confirmation.
          await api(`/months/${destination}/prepare`, {
            method: "POST",
            key: `entry-month-${destination}-${entry?.id ?? "new"}`.slice(
              0,
              128,
            ),
          });
          await mutation.run(
            entry ? `/transactions/${entry.id}` : "/transactions",
            entry ? "PUT" : "POST",
            {
              type: kind === "extra" ? "income" : "expense",
              incomeKind: kind === "extra" ? "extra" : null,
              categoryId: kind === "extra" ? null : categoryId,
              amountSatang,
              occurredOn: date,
              note,
            },
            async () => {
              onDirty(false);
              await onSaved();
              onClose();
            },
          );
        }}
      >
        <fieldset disabled={mutation.pending}>
          <legend>ประเภทรายการ</legend>
          <div className="segmented">
            {[
              ["expense", "ใช้จ่าย"],
              ["saving", "เก็บ/ลงทุน"],
              ["extra", "รายได้เสริม"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={kind === value}
                className={kind === value ? "selected" : ""}
                onClick={() => {
                  if (value !== kind) {
                    setKind(value);
                    setCategoryId("");
                    setCategoryNotice(true);
                    dirty();
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {categoryNotice && (
            <p className="muted" role="status">
              เปลี่ยนประเภทแล้ว กรุณาเลือกหมวดใหม่
            </p>
          )}
          <MoneyInput
            required
            value={amount}
            onChange={(value) => {
              setAmount(value);
              dirty();
            }}
          />
          {kind !== "extra" && (
            <CategorySelect
              categories={categories}
              kind={kind}
              value={categoryId}
              originalId={entry?.categoryId}
              onChange={(value) => {
                setCategoryId(value);
                dirty();
              }}
            />
          )}
          <DateField
            value={date}
            onChange={(value) => {
              setDate(value);
              dirty();
            }}
          />
          {date.slice(0, 7) !== month && (
            <Notice>
              รายการจะย้ายไปเดือน {date.slice(0, 7)}{" "}
              ยอดทั้งสองเดือนจะเปลี่ยนตามวันที่นี้
            </Notice>
          )}
          <label>
            โน้ต
            <textarea
              name="note"
              rows={3}
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                dirty();
              }}
            />
            <small>{[...note].length}/500 ตัวอักษร</small>
            <FieldMessage name="note" />
          </label>
        </fieldset>
        {mutation.error && <Notice error>{mutation.error}</Notice>}
        <div className="actions">
          <button type="button" onClick={close} disabled={mutation.pending}>
            ยกเลิก
          </button>
          <button className="primary" disabled={mutation.pending}>
            {mutation.pending ? "กำลังบันทึก…" : "บันทึกรายการ"}
          </button>
        </div>
      </Form>
    </Modal>
  );
}
