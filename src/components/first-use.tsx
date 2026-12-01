"use client";
import { SectionHead } from "./ui/presentation";
import { useState } from "react";
import { Form, MoneyInput, Notice, useMutation } from "./ui/controls";
import { parseMoney } from "@/lib/domain/money";
import { decimal } from "@/lib/client/api";
const samples = [
  { name: "อาหารและเครื่องดื่ม", kind: "expense" },
  { name: "เดินทาง", kind: "expense" },
  { name: "ค่าใช้จ่ายในบ้าน", kind: "expense" },
  { name: "เก็บ/ลงทุน", kind: "saving" },
];
export function FirstUse({
  month,
  defaultSalary,
  done,
  onDirty,
}: {
  month: string;
  defaultSalary: number;
  done: () => Promise<void>;
  onDirty: (dirty: boolean) => void;
}) {
  const [salary, setSalary] = useState(decimal(defaultSalary)),
    [selected, setSelected] = useState<number[]>([]);
  const mutation = useMutation();
  return (
    <section className="surface onboarding">
      <SectionHead title="เริ่มวางแผนเงินเดือนของคุณ" description="ตั้งเงินเดือนเริ่มต้นและเลือกหมวดที่ใช้จริง ตั้งงบภายหลังได้" />
      <Form
        submit={() =>
          mutation.run(
            "/setup",
            "POST",
            {
              month,
              defaultSalarySatang: parseMoney(salary),
              categories: selected.map((index) => samples[index]),
            },
            async () => {
              onDirty(false);
              await done();
            },
          )
        }
      >
        <fieldset disabled={mutation.pending}>
          <MoneyInput
            label="เงินเดือนเริ่มต้น (บาท)"
            value={salary}
            onChange={(value) => {
              setSalary(value);
              onDirty(true);
            }}
          />
          <p>เริ่มที่ 0 บาทได้ และปรับเงินเดือนแต่ละเดือนภายหลัง</p>
          <fieldset className="sample-categories">
          <legend>เลือกหมวดตัวอย่าง (เลือกได้ตามต้องการ)</legend>
          {samples.map((sample, index) => (
            <label className="check-label" key={sample.name}>
              <input
                type="checkbox"
                checked={selected.includes(index)}
                onChange={(event) => {
                  setSelected(
                    event.target.checked
                      ? [...selected, index]
                      : selected.filter((item) => item !== index),
                  );
                  onDirty(true);
                }}
              />
              {sample.name} ·{" "}
              {sample.kind === "saving" ? "เก็บ/ลงทุน" : "ใช้จ่าย"}
            </label>
          ))}
          </fieldset>
          <p className="muted">
            เพิ่มหมวดของคุณเองได้ในหน้าตั้งค่า
            จะไม่มีรายการหรือยอดพอร์ตตัวอย่างถูกสร้าง
          </p>
        </fieldset>
        {mutation.error && <Notice error>{mutation.error}</Notice>}
        <div className="actions">
          <button className="primary" disabled={mutation.pending}>
            {mutation.pending
              ? "กำลังเตรียมเดือน…"
              : "เริ่มใช้งาน · ตั้งงบภายหลังได้"}
          </button>
        </div>
      </Form>
    </section>
  );
}
