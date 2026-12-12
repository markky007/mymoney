"use client";
import { useEffect, useRef, useState } from "react";
import type { Category, Entry } from "@/lib/domain/models";
import { defaultDate, formatMonth, monthOf, parseDate } from "@/lib/domain/calendar";
import { parseMoney } from "@/lib/domain/money";
import { decimal, api } from "@/lib/client/api";
import {
  CategorySelect,
  ConfirmDialog,
  DateField,
  DiscardDialog,
  FieldError,
  FieldMessage,
  Form,
  Modal,
  MoneyInput,
  Notice,
  Segmented,
  useExit,
  useMutation,
} from "../ui/controls";
import { DeleteEntryDialog } from "./delete-entry-dialog";

export function EntryPanel({
  entry,
  month,
  categories,
  onClose,
  onSaved,
  onDeleted,
  onDirty,
}: {
  entry?: Entry;
  month: string;
  categories: Category[];
  onClose: () => void;
  onSaved: () => Promise<void>;
  onDeleted: () => Promise<void>;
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
  const [discarding, setDiscarding] = useState(false),
    [crossMonth, setCrossMonth] = useState(false),
    [savedCount, setSavedCount] = useState(0);
  const again = useRef(false),
    refocus = useRef(false),
    formRef = useRef<HTMLDivElement>(null);
  const mutation = useMutation(),
    { closing, exit } = useExit(),
    [deleting, setDeleting] = useState(false);
  useEffect(() => {
    // The form is disabled while saving, so focus returns to the amount once it is enabled again.
    if (!refocus.current || mutation.pending) return;
    refocus.current = false;
    formRef.current?.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
  }, [mutation.pending, savedCount]);
  function dirty() {
    setChanged(true);
    onDirty(true);
  }
  function close() {
    if (changed) setDiscarding(true);
    else {
      onDirty(false);
      exit();
    }
  }
  async function save() {
    const amountSatang = parseMoney(amount, false);
    const destination = monthOf(date);
    // Month preparation is a separate, explicit mutation after cross-month confirmation.
    await api(`/months/${destination}/prepare`, {
      method: "POST",
      key: `entry-month-${destination}-${entry?.id ?? "new"}`.slice(0, 128),
    });
    const keepOpen = again.current;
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
        if (keepOpen) {
          // Keep type, category and date: logging several items in a row is the common case.
          setAmount("");
          setNote("");
          setChanged(false);
          refocus.current = true;
          setSavedCount((count) => count + 1);
        } else exit();
      },
    );
  }
  return (
    <>
    <Modal
      title={entry ? "แก้ไขรายการ" : "เพิ่มรายการ"}
      onClose={close}
      onExited={onClose}
      closing={closing}
      panel
      pending={mutation.pending}
    >
      {entry?.recurringTemplateId && (
        <Notice>แก้เฉพาะรายการนี้ ไม่เปลี่ยนรายการประจำหรือเดือนอื่น</Notice>
      )}
      <p className="muted">{formatMonth(month)} · บันทึกตามวันที่ของรายการ</p>
      {savedCount > 0 && (
        <p className="entry-saved" role="status">
          บันทึกแล้ว {savedCount} รายการ · กรอกรายการถัดไปได้เลย
        </p>
      )}
      <div ref={formRef}>
      <Form
        submit={async () => {
          parseMoney(amount, false);
          parseDate(date);
          const destination = monthOf(date);
          if (kind !== "extra" && !categoryId)
            throw new FieldError("categoryId", "กรุณาเลือกหมวด");
          if ([...note].length > 500)
            throw new FieldError("note", "โน้ตไม่เกิน 500 ตัวอักษร");
          if (destination !== month) {
            setCrossMonth(true);
            return;
          }
          await save();
        }}
      >
        <fieldset disabled={mutation.pending}>
          <MoneyInput
            hero
            required
            initialFocus
            value={amount}
            onChange={(value) => {
              setAmount(value);
              dirty();
            }}
          />
          <Segmented
            label="ประเภทรายการ"
            value={kind}
            options={[
              ["expense", "ใช้จ่าย"],
              ["saving", "เก็บ/ลงทุน"],
              ["extra", "รายได้เสริม"],
            ]}
            onChange={(value) => {
              setKind(value);
              setCategoryId("");
              setCategoryNotice(true);
              dirty();
            }}
          />
          {categoryNotice && kind !== "extra" && (
            <p className="muted" role="status">
              เปลี่ยนประเภทแล้ว กรุณาเลือกหมวดใหม่
            </p>
          )}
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
              รายการจะย้ายไปเดือน {formatMonth(date.slice(0, 7))}{" "}
              ยอดทั้งสองเดือนจะเปลี่ยนตามวันที่นี้
            </Notice>
          )}
          <label className="note-field">
            โน้ต
            <textarea
              name="note"
              rows={2}
              placeholder="ไม่บังคับ"
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                dirty();
              }}
            />
            <small className="note-count">{[...note].length}/500 ตัวอักษร</small>
            <FieldMessage name="note" />
          </label>
        </fieldset>
        {mutation.error && <Notice error>{mutation.error}</Notice>}
        {entry && entry.incomeKind !== "salary" && (
          <button
            type="button"
            className="text-danger entry-delete"
            disabled={mutation.pending}
            onClick={() => setDeleting(true)}
          >
            ลบรายการนี้
          </button>
        )}
        <div className="actions">
          <button type="button" className="cancel" onClick={close} disabled={mutation.pending}>
            ยกเลิก
          </button>
          {!entry && (
            <button
              type="button"
              disabled={mutation.pending}
              onClick={(event) => {
                again.current = true;
                event.currentTarget.closest("form")?.requestSubmit();
              }}
            >
              บันทึกและเพิ่มอีก
            </button>
          )}
          <button
            className="primary"
            disabled={mutation.pending}
            onClick={() => {
              again.current = false;
            }}
          >
            {mutation.pending ? "กำลังบันทึก…" : "บันทึกรายการ"}
          </button>
        </div>
      </Form>
      </div>
    </Modal>
    {discarding && (
      <DiscardDialog
        onClose={() => setDiscarding(false)}
        onDiscard={() => {
          setDiscarding(false);
          onDirty(false);
          exit();
        }}
      />
    )}
    {deleting && entry && (
      <DeleteEntryDialog
        entry={entry}
        onClose={() => setDeleting(false)}
        onDeleted={async () => {
          setDeleting(false);
          onDirty(false);
          await onDeleted();
          exit();
        }}
      />
    )}
    {crossMonth && (
      <ConfirmDialog
        title="บันทึกไปเดือนอื่น?"
        tone="primary"
        confirmLabel="บันทึกต่อ"
        cancelLabel="กลับไปแก้วันที่"
        pending={mutation.pending}
        onClose={() => setCrossMonth(false)}
        onConfirm={async () => {
          try {
            await save();
            setCrossMonth(false);
          } catch (error) {
            setCrossMonth(false);
            mutation.setError(error instanceof Error ? error.message : "ยังบันทึกไม่ได้");
          }
        }}
      >
        รายการนี้จะอยู่ในเดือน {formatMonth(monthOf(date))} ต้องการบันทึกต่อหรือไม่?
      </ConfirmDialog>
    )}
    </>
  );
}
