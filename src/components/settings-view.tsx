"use client";
import { RecurringPanel } from "./recurring-panel";
import { ExportPanel } from "./export-panel";
import { useState } from "react";
import type { Category, Settings } from "@/lib/domain/models";
import { decimal } from "@/lib/client/api";
import { parseMoney } from "@/lib/domain/money";
import {
  ConfirmDialog,
  EmptyState,
  Form,
  Modal,
  MoneyInput,
  Notice,
  useMutation,
} from "./ui/controls";

export function SettingsView({
  data,
  categories,
  refresh,
  onDirty,
  initialSection,
}: {
  initialSection: string;
  data: Settings;
  categories: Category[];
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
  const mutation = useMutation();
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
    if (!dirty || window.confirm("ทิ้งการแก้ไขที่ยังไม่บันทึกหรือไม่?")) {
      setEditing(null);
      clear();
    }
  }
  function switchTab(value: string) {
    if (!dirty || window.confirm("ทิ้งการแก้ไขที่ยังไม่บันทึกหรือไม่?")) {
      clear();
      setTab(value);
      setSalary(decimal(data.defaultSalarySatang));
    }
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
        <section className="surface settings-form">
          <h2>เงินเดือนเริ่มต้น</h2>
          <p className="muted">
            ใช้กับเดือนที่ยังไม่สร้างเท่านั้น
            เงินเดือนของเดือนเดิมแก้ได้ที่หน้าเดือน
          </p>
          <Form
            submit={() =>
              mutation.run(
                "/settings",
                "PUT",
                { defaultSalarySatang: parseMoney(salary) },
                async () => {
                  clear();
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
      ) : (
        <section className="surface">
          <div className="section-head">
            <div>
              <h2>หมวดงบของคุณ</h2>
              <p className="muted">
                การเปลี่ยนชื่อสะท้อนในประวัติ
                หมวดที่มีประวัติให้เก็บถาวรแทนการลบ
              </p>
            </div>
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
          </div>
          {!categories.length && (
            <EmptyState title="ยังไม่มีหมวดงบ">
              เพิ่มหมวดใช้จ่ายหรือเก็บ/ลงทุนที่คุณต้องการ
            </EmptyState>
          )}
          {categories.map((category, index) => (
            <article className="category-row" key={category.id}>
              <div>
                <strong>{category.name}</strong>
                <span className="muted">
                  {category.kind === "saving" ? "เก็บ/ลงทุน" : "ใช้จ่าย"}
                  {category.archivedAt ? " · เก็บถาวร" : ""}
                </span>
              </div>
              <div className="category-actions">
                <button
                  disabled={mutation.pending || index === 0}
                  aria-label={`เลื่อน ${category.name} ขึ้น`}
                  onClick={() => {
                    const ids = categories.map((c) => c.id);
                    [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]];
                    void mutation.run(
                      "/categories/reorder",
                      "PUT",
                      { ids },
                      refresh,
                    );
                  }}
                >
                  เลื่อนขึ้น
                </button>
                <button
                  disabled={mutation.pending || index === categories.length - 1}
                  aria-label={`เลื่อน ${category.name} ลง`}
                  onClick={() => {
                    const ids = categories.map((c) => c.id);
                    [ids[index + 1], ids[index]] = [ids[index], ids[index + 1]];
                    void mutation.run(
                      "/categories/reorder",
                      "PUT",
                      { ids },
                      refresh,
                    );
                  }}
                >
                  เลื่อนลง
                </button>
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
      <RecurringPanel categories={categories} onDirty={onDirty} />
      <ExportPanel />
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
              <label>
                ชนิดหมวด
                <select
                  value={kind}
                  disabled={editing !== "new" && !!editing.referenced}
                  onChange={(event) => {
                    setKind(event.target.value);
                    mark();
                  }}
                >
                  <option value="expense">ใช้จ่าย</option>
                  <option value="saving">เก็บ/ลงทุน</option>
                </select>
              </label>
              {editing !== "new" && !!editing.referenced && (
                <p className="muted">
                  หมวดมีประวัติแล้ว จึงเปลี่ยนชนิดไม่ได้
                  หากต้องการชนิดอื่นให้สร้างหมวดใหม่
                </p>
              )}
            </fieldset>
            {mutation.error && <Notice error>{mutation.error}</Notice>}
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
          onClose={() => setConfirm(null)}
          pending={mutation.pending}
          onConfirm={() =>
            mutation.run(
              `/categories/${confirm.category.id}`,
              confirm.action === "archive" ? "PATCH" : "DELETE",
              confirm.action === "archive" ? { action: "archive" } : {},
              async () => {
                setConfirm(null);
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
    </>
  );
}
