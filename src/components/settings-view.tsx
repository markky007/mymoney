"use client";
import { SectionHead } from "./ui/presentation";
import { RecurringPanel } from "./recurring-panel";
import { ExportPanel } from "./export-panel";
import { ThemeToggle } from "./ui/theme-toggle";
import { useRef, useState } from "react";
import type { Category, Settings } from "@/lib/domain/models";
import { decimal } from "@/lib/client/api";
import { parseMoney } from "@/lib/domain/money";
import {
  ConfirmDialog,
  DiscardDialog,
  EmptyState,
  Form,
  Modal,
  MoneyInput,
  Notice,
  Segmented,
  useMutation,
} from "./ui/controls";

export function SettingsView({
  data,
  categories,
  notify,
  refresh,
  onDirty,
  initialSection,
  navigate,
}: {
  initialSection: string;
  navigate: (url: string) => void;
  data: Settings;
  categories: Category[];
  notify: (text: string) => void;
  refresh: () => Promise<void>;
  onDirty: (dirty: boolean) => void;
}) {
  const [tab, setTab] = useState(initialSection),
    [salary, setSalary] = useState(decimal(data.defaultSalarySatang));
  const [editing, setEditing] = useState<Category | "new" | null>(null),
    [name, setName] = useState(""),
    [kind, setKind] = useState("expense");
  const [confirm, setConfirm] = useState<{
    category: Category;
    action: "delete" | "archive";
  } | null>(null);
  const [discard, setDiscard] = useState<{ tab?: string } | null>(null);
  const mutation = useMutation();
  const drag = useRef<{ from: number; to: number; pointerId: number } | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  function reorder(from: number, to: number) {
    if (mutation.pending || from === to || to < 0 || to >= categories.length) return;
    const ids = categories.map((category) => category.id);
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    void mutation.run("/categories/reorder", "PUT", { ids }, async () => {
      notify("จัดลำดับหมวดแล้ว");
      await refresh();
    });
  }
  function cancelDrag() {
    drag.current = null;
    setDropIndex(null);
  }
  const [dirty, setDirty] = useState(false);
  function mark() {
    setDirty(true);
    onDirty(true);
  }
  function clear() {
    setDirty(false);
    onDirty(false);
  }
  function close() {
    if (dirty) setDiscard({});
    else {
      setEditing(null);
      clear();
    }
  }
  function changeTab(value: string) {
    clear();
    setTab(value);
    navigate(`/settings?section=${value}`);
    setSalary(decimal(data.defaultSalarySatang));
  }
  function switchTab(value: string) {
    if (dirty) setDiscard({ tab: value });
    else changeTab(value);
  }
  return (
    <>
      <div className="section-tabs" role="group" aria-label="ส่วนตั้งค่า">
        <button
          aria-pressed={tab === "general"}
          onClick={() => switchTab("general")}
        >
          ทั่วไป
        </button>
        <button
          aria-pressed={tab === "categories"}
          onClick={() => switchTab("categories")}
        >
          หมวดงบ
        </button>
      </div>
      {tab === "general" ? (
        <>
        <section className="surface">
          <SectionHead title="โหมดสี" description="เลือกสว่าง มืด หรือให้ตามการตั้งค่าของอุปกรณ์" />
          <ThemeToggle />
        </section>
        <section className="surface settings-form">
          <SectionHead title="เงินเดือนเริ่มต้น" description="ใช้กับเดือนที่ยังไม่สร้างเท่านั้น เงินเดือนของเดือนเดิมแก้ได้ที่หน้าเดือน" />
          <Form
            submit={() =>
              mutation.run(
                "/settings",
                "PUT",
                { defaultSalarySatang: parseMoney(salary) },
                async () => {
                  clear();
                  notify("บันทึกเงินเดือนเริ่มต้นแล้ว");
                  await refresh();
                },
              )
            }
          >
            <MoneyInput
              label="เงินเดือนเริ่มต้น (บาท)"
              value={salary}
              disabled={mutation.pending}
              onChange={(value) => {
                setSalary(value);
                mark();
              }}
            />
            {mutation.error && <Notice error>{mutation.error}</Notice>}
            <div className="actions">
              <button className="primary" disabled={mutation.pending}>
                {mutation.pending ? "กำลังบันทึก…" : "บันทึกเงินเดือนเริ่มต้น"}
              </button>
            </div>
          </Form>
          <dl className="fixed-settings">
            <div>
              <dt>สกุลเงิน</dt>
              <dd>THB · บาทไทย</dd>
            </div>
            <div>
              <dt>เขตเวลา</dt>
              <dd>Asia/Bangkok</dd>
            </div>
          </dl>
        </section>
        <RecurringPanel categories={categories} onDirty={onDirty} />
        <ExportPanel />
        </>
      ) : (
        <section className="surface categories-panel">
          <SectionHead title="หมวดงบของคุณ" description="การเปลี่ยนชื่อสะท้อนในประวัติ หมวดที่มีประวัติให้เก็บถาวรแทนการลบ" action={
            <button
              className="primary"
              disabled={mutation.pending}
              onClick={() => {
                setName("");
                setKind("expense");
                setEditing("new");
                mutation.setError("");
              }}
            >
              เพิ่มหมวด
            </button>
          } />
          {!categories.length && (
            <EmptyState title="ยังไม่มีหมวดงบ">
              เพิ่มหมวดใช้จ่ายหรือเก็บ/ลงทุนที่คุณต้องการ
            </EmptyState>
          )}
          <p className="muted" id="category-reorder-help">
            ลากที่จุดจับเพื่อจัดลำดับ แล้วปล่อยเพื่อบันทึก หรือใช้ปุ่มลูกศรขึ้น/ลงเมื่อเลือกจุดจับ
          </p>
          {categories.map((category, index) => (
            <article
              className={`category-row${dropIndex === index ? " category-drop-target" : ""}`}
              key={category.id}
              data-category-index={index}
            >
              <div className="category-heading">
                <button
                  type="button"
                  className="category-drag-handle"
                  aria-label={`จัดลำดับ ${category.name}`}
                  aria-describedby="category-reorder-help"
                  disabled={mutation.pending || categories.length < 2}
                  onPointerDown={(event) => {
                    if (!event.isPrimary || event.button !== 0) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    drag.current = { from: index, to: index, pointerId: event.pointerId };
                    setDropIndex(index);
                  }}
                  onPointerMove={(event) => {
                    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
                    const row = document.elementFromPoint(event.clientX, event.clientY)
                      ?.closest<HTMLElement>("[data-category-index]");
                    if (!row) return;
                    const target = Number(row.dataset.categoryIndex);
                    drag.current.to = target;
                    setDropIndex(target);
                  }}
                  onPointerUp={(event) => {
                    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
                    const { from, to } = drag.current;
                    cancelDrag();
                    event.currentTarget.releasePointerCapture(event.pointerId);
                    reorder(from, to);
                  }}
                  onPointerCancel={cancelDrag}
                  onLostPointerCapture={cancelDrag}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      cancelDrag();
                    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                      event.preventDefault();
                      reorder(index, index + (event.key === "ArrowUp" ? -1 : 1));
                    }
                  }}
                >
                  <svg width="20" height="24" viewBox="0 0 20 24" fill="currentColor" aria-hidden="true">
                    {[6, 12, 18].map((y) => (
                      <g key={y}><circle cx="6" cy={y} r="1.5" /><circle cx="14" cy={y} r="1.5" /></g>
                    ))}
                  </svg>
                </button>
                <div className="category-info">
                  <strong>{category.name}</strong>
                  <span className="muted">
                    {category.kind === "saving" ? "เก็บ/ลงทุน" : "ใช้จ่าย"}
                    {category.archivedAt ? " · เก็บถาวร" : ""}
                  </span>
                </div>
              </div>
              <div className="category-actions">
                <button
                  disabled={mutation.pending}
                  onClick={() => {
                    setEditing(category);
                    setName(category.name);
                    setKind(category.kind);
                    mutation.setError("");
                  }}
                >
                  แก้ไข
                </button>
                {!category.archivedAt && (
                  <button
                    disabled={mutation.pending}
                    onClick={() => {
                      setConfirm({ category, action: "archive" });
                      mutation.setError("");
                    }}
                  >
                    เก็บถาวร
                  </button>
                )}
                {!category.referenced && (
                  <button
                    className="text-danger"
                    disabled={mutation.pending}
                    onClick={() => {
                      setConfirm({ category, action: "delete" });
                      mutation.setError("");
                    }}
                  >
                    ลบ
                  </button>
                )}
              </div>
            </article>
          ))}
          {mutation.error && !editing && !confirm && (
            <Notice error>{mutation.error}</Notice>
          )}
        </section>
      )}
      {editing && (
        <Modal
          title={editing === "new" ? "เพิ่มหมวด" : "แก้ไขหมวด"}
          onClose={close}
          pending={mutation.pending}
        >
          <Form
            submit={async () => {
              if (!name.trim() || [...name.trim()].length > 100)
                throw new TypeError("ชื่อหมวดต้องมี 1–100 ตัวอักษร");
              await mutation.run(
                editing === "new" ? "/categories" : `/categories/${editing.id}`,
                editing === "new" ? "POST" : "PUT",
                { name: name.trim(), kind },
                async () => {
                  clear();
                  setEditing(null);
                  notify("บันทึกหมวดแล้ว");
                  await refresh();
                },
              );
            }}
          >
            <fieldset disabled={mutation.pending}>
              <label>
                ชื่อหมวด
                <input
                  required
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    mark();
                  }}
                />
              </label>
              <Segmented
                label="ชนิดหมวด"
                value={kind}
                disabled={editing !== "new" && !!editing.referenced}
                options={[
                  ["expense", "ใช้จ่าย"],
                  ["saving", "เก็บ/ลงทุน"],
                ]}
                onChange={(value) => {
                  setKind(value);
                  mark();
                }}
              />
              {editing !== "new" && !!editing.referenced && (
                <p className="muted">
                  หมวดมีประวัติแล้ว จึงเปลี่ยนชนิดไม่ได้
                  หากต้องการชนิดอื่นให้สร้างหมวดใหม่
                </p>
              )}
            </fieldset>
            {mutation.error && <Notice error>{mutation.error}</Notice>}
            {editing !== "new" && (
              <div className="category-manage">
                {!editing.archivedAt && (
                  <button
                    type="button"
                    disabled={mutation.pending}
                    onClick={() => {
                      setConfirm({ category: editing, action: "archive" });
                      mutation.setError("");
                    }}
                  >
                    เก็บถาวร
                  </button>
                )}
                {!editing.referenced && (
                  <button
                    type="button"
                    className="text-danger"
                    disabled={mutation.pending}
                    onClick={() => {
                      setConfirm({ category: editing, action: "delete" });
                      mutation.setError("");
                    }}
                  >
                    ลบ
                  </button>
                )}
              </div>
            )}
            <div className="actions">
              <button className="primary" disabled={mutation.pending}>
                บันทึกหมวด
              </button>
            </div>
          </Form>
        </Modal>
      )}
      {confirm && (
        <ConfirmDialog
          title={confirm.action === "archive" ? "เก็บหมวดถาวร?" : "ลบหมวด?"}
          confirmLabel={confirm.action === "archive" ? "เก็บหมวดถาวร" : "ลบหมวด"}
          onClose={() => setConfirm(null)}
          pending={mutation.pending}
          onConfirm={() =>
            mutation.run(
              `/categories/${confirm.category.id}`,
              confirm.action === "archive" ? "PATCH" : "DELETE",
              confirm.action === "archive" ? { action: "archive" } : {},
              async () => {
                setConfirm(null);
                setEditing(null);
                clear();
                notify(confirm.action === "archive" ? "เก็บหมวดถาวรแล้ว" : "ลบหมวดแล้ว");
                await refresh();
              },
            )
          }
        >
          {confirm.category.name} ·{" "}
          {confirm.action === "archive"
            ? "ประวัติและงบเดิมยังอยู่ หมวดจะไม่ถูกเติมเข้าเดือนใหม่ และรายการประจำของหมวดจะปิด"
            : "หมวดนี้ไม่มีประวัติ การลบจะนำออกจากระบบ"}
          {mutation.error && <Notice error>{mutation.error}</Notice>}
        </ConfirmDialog>
      )}
      {discard && (
        <DiscardDialog
          onClose={() => setDiscard(null)}
          onDiscard={() => {
            const target = discard.tab;
            setDiscard(null);
            if (target) changeTab(target);
            else {
              setEditing(null);
              clear();
            }
          }}
        />
      )}
    </>
  );
}
