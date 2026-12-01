"use client";
import { useId, useState } from "react";
import type { Entry } from "@/lib/domain/models";
import { bangkokToday } from "@/lib/domain/calendar";
import { formatMoney } from "@/lib/domain/money";
import { ConfirmDialog, Notice, useMutation } from "../ui/controls";
export function TransactionList({
  entries,
  edit,
  refresh,
  groupByDate = false,
}: {
  entries: Entry[];
  edit: (entry: Entry) => void;
  refresh: () => Promise<void>;
  groupByDate?: boolean;
}) {
  const [deleting, setDeleting] = useState<Entry | null>(null),
    mutation = useMutation();
  const listId = useId();
  const today = bangkokToday();
  const dateFormat = new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok",
  });
  const groups: { date: string; entries: Entry[] }[] = [];
  for (const entry of entries) {
    const last = groups.at(-1);
    if (last && (!groupByDate || last.date === entry.occurredOn)) last.entries.push(entry);
    else groups.push({ date: entry.occurredOn, entries: [entry] });
  }
  return (
    <>
      <div className="transaction-list">
        {groups.map((group, index) => (
          <section className="transaction-day" key={group.entries[0].id} aria-labelledby={groupByDate ? `${listId}-${index}` : undefined}>
            {groupByDate && <h3 className="transaction-date" id={`${listId}-${index}`}>
              <time dateTime={group.date}>{dateFormat.format(new Date(`${group.date}T00:00:00+07:00`))}{group.date === today ? " · วันนี้" : ""}</time>
              <span>{group.entries.length} รายการ</span>
            </h3>}
            <div className="entry-list" role="list">
              {group.entries.map((entry) => (
                <article className="entry transaction-row" key={entry.id} role="listitem">
                  <div className="entry-info">
                    <strong>
                      {entry.categoryName ??
                        (entry.incomeKind === "salary" ? "เงินเดือน" : "รายได้เสริม")}
                    </strong>
                    {entry.recurringTemplateId && (
                      <small>
                        รายการประจำ
                        {entry.occurredOn > today
                          ? " · อนาคต (รวมในยอดจริงแล้ว)"
                          : ""}
                      </small>
                    )}
                  </div>
                  <div className="entry-meta">
                    {!groupByDate && <time className="muted" dateTime={entry.occurredOn}>{dateFormat.format(new Date(`${entry.occurredOn}T00:00:00+07:00`))}</time>}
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
                        title="แก้ไขรายการ"
                        onClick={() => edit(entry)}
                        aria-label={`แก้ไข ${entry.categoryName ?? "รายได้เสริม"} ${entry.occurredOn}`}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15v5Z" /></svg>
                      </button>
                      <button
                        className="text-danger"
                        title="ลบรายการ"
                        onClick={() => {
                          mutation.setError("");
                          setDeleting(entry);
                        }}
                        aria-label={`ลบ ${entry.categoryName ?? "รายได้เสริม"} ${entry.occurredOn}`}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" /></svg>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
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
