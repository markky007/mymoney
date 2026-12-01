"use client";
import { useState } from "react";
import type { Entry } from "@/lib/domain/models";
import { bangkokToday } from "@/lib/domain/calendar";
import { formatMoney } from "@/lib/domain/money";
import { ConfirmDialog, Notice, useMutation } from "../ui/controls";
export function TransactionList({
  entries,
  edit,
  refresh,
}: {
  entries: Entry[];
  edit: (entry: Entry) => void;
  refresh: () => Promise<void>;
}) {
  const [deleting, setDeleting] = useState<Entry | null>(null),
    mutation = useMutation();
  return (
    <>
      <div className="entry-list" role="list">
        {entries.map((entry) => (
          <article className="entry" key={entry.id} role="listitem">
            <div className="entry-info">
              <strong>
                {entry.categoryName ??
                  (entry.incomeKind === "salary" ? "เงินเดือน" : "รายได้เสริม")}
              </strong>
              {entry.recurringTemplateId && (
                <small>
                  รายการประจำ
                  {entry.occurredOn > bangkokToday()
                    ? " · อนาคต (รวมในยอดจริงแล้ว)"
                    : ""}
                </small>
              )}
            </div>
            <div className="entry-meta">
              <time className="muted" dateTime={entry.occurredOn}>{entry.occurredOn}</time>
              <span className={`entry-kind ${entry.kind === "saving" || entry.type === "income" ? "positive" : "muted"}`}>
                {entry.kind === "saving" ? "เก็บ/ลงทุน" : entry.type === "income" ? "รายได้" : "ใช้จ่าย"}
              </span>
              {entry.archivedAt && <small>หมวดเก็บถาวร</small>}
            </div>
            <strong
              className={`amount ${entry.kind === "saving" || entry.type === "income" ? "positive" : ""}`}
            >
              {formatMoney(entry.amountSatang)}
            </strong>
            {entry.note && <p className="entry-note">{entry.note}</p>}
            {entry.incomeKind !== "salary" && (
              <div className="entry-actions">
                <button
                  onClick={() => edit(entry)}
                  aria-label={`แก้ไข ${entry.categoryName ?? "รายได้เสริม"} ${entry.occurredOn}`}
                >
                  แก้ไข
                </button>
                <button
                  className="text-danger"
                  onClick={() => {
                    mutation.setError("");
                    setDeleting(entry);
                  }}
                  aria-label={`ลบ ${entry.categoryName ?? "รายได้เสริม"} ${entry.occurredOn}`}
                >
                  ลบ
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
      {deleting && (
        <ConfirmDialog
          title="ลบรายการนี้?"
          pending={mutation.pending}
          onClose={() => setDeleting(null)}
          onConfirm={() =>
            mutation.run(
              `/transactions/${deleting.id}`,
              "DELETE",
              {},
              async () => {
                setDeleting(null);
                await refresh();
              },
            )
          }
        >
          {deleting.categoryName ?? "รายได้เสริม"} · {deleting.occurredOn} ·{" "}
          {formatMoney(deleting.amountSatang)} การลบจะปรับยอดของเดือนนี้
          {mutation.error && <Notice error>{mutation.error}</Notice>}
        </ConfirmDialog>
      )}
    </>
  );
}
