"use client";
import type { Entry } from "@/lib/domain/models";
import { formatDate } from "@/lib/domain/calendar";
import { formatMoney } from "@/lib/domain/money";
import { ConfirmDialog, Notice, useMutation } from "../ui/controls";

/** Shared by the transaction list (desktop) and the edit sheet (mobile) so deleting behaves identically. */
export function DeleteEntryDialog({
  entry,
  onClose,
  onDeleted,
}: {
  entry: Entry;
  onClose: () => void;
  onDeleted: () => void | Promise<void>;
}) {
  const mutation = useMutation();
  return (
    <ConfirmDialog
      title="ลบรายการนี้?"
      confirmLabel="ลบรายการ"
      pending={mutation.pending}
      onClose={onClose}
      onConfirm={() =>
        mutation.run(`/transactions/${entry.id}`, "DELETE", {}, async () => {
          await onDeleted();
        })
      }
    >
      {entry.categoryName ?? "รายได้เสริม"} · {formatDate(entry.occurredOn)} ·{" "}
      {formatMoney(entry.amountSatang)} การลบจะปรับยอดของเดือนนี้และย้อนกลับไม่ได้
      {mutation.error && <Notice error>{mutation.error}</Notice>}
    </ConfirmDialog>
  );
}
