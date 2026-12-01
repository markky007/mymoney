# MyMoney — Implementation task breakdown

วันที่จัดทำ: 30 พฤศจิกายน 2026 (Asia/Bangkok)  
สถานะล่าสุด: Phase 0 (T01–T06) DONE — 1 ธันวาคม 2026; Phase 1 (T07–T22) DONE — 1 ธันวาคม 2026; Phase 2 (T23–T29) DONE — 1 ธันวาคม 2026; Phase 3 (T30–T33) DONE — 1 ธันวาคม 2026; release acceptance ที่เหลือดู T34

หลักฐานและ handoff: [Phase 0](docs/phase-0-verification.md), [Phase 1](docs/verification.md), [Phase 2](docs/phase-2-verification.md), [Phase 3](docs/phase-3-verification.md); decisions: [docs/decisions.md](docs/decisions.md); contracts: [docs/contracts.md](docs/contracts.md)

## 1. ฐานข้อมูลของแผนและขอบเขต

สำรวจไฟล์ทั้งหมดใน project ณ วันที่จัดทำ พบเอกสารต้นทาง 3 ไฟล์ ยังไม่มี source code, package manifest, database migration, test หรือ deployment configuration ดังนั้น path โค้ดในแผนนี้เป็น **ข้อเสนอสำหรับสร้างใหม่** ไม่ใช่ไฟล์ที่มีอยู่แล้ว

| เอกสาร                             | ใช้เป็นฐาน                                | จุดอ้างอิงหลัก                                      |
| ---------------------------------- | ----------------------------------------- | --------------------------------------------------- |
| [Spec.md](Spec.md)                 | ความต้องการ ระบบข้อมูล สูตร และขอบเขต     | FR-1–FR-10; ข้อ 3, 6–10                             |
| [PRODUCT.md](PRODUCT.md)           | บริบทผู้ใช้ ข้อจำกัด และสถานะหลักฐาน      | Users, Capabilities and Constraints, Open Decisions |
| [UX-UI-DESIGN.md](UX-UI-DESIGN.md) | โครงหน้าจอ interaction tokens และเกณฑ์ UX | ข้อ 2–11                                            |

ให้ Spec เป็นฐานพฤติกรรม; PRODUCT ให้บริบท; รายละเอียด UX ที่ระบุว่าเป็นข้อเสนอไม่ถือว่าได้รับอนุมัติแล้ว หากเอกสารกำกวมหรือขัดกัน ให้บันทึก decision ก่อน implement ส่วนที่ได้รับผลกระทบ ไม่ให้ agent ตัดสินเงียบ ๆ

เป้าหมาย: เว็บส่วนตัวสำหรับผู้ใช้คนเดียว ใช้มือถือและคอมพิวเตอร์เท่า ๆ กัน จัดสรรเงินเดือน บันทึกรายจ่าย/เงินเก็บ ดูงบและแนวโน้ม ใช้ THB และ Asia/Bangkok เสมอ

ขอบเขตที่ไม่เพิ่ม: multi-user/roles, ใบเสร็จ/AI อ่านสลิป, notification, budget carryover, import/restore, หลายสกุลเงิน, แยกรายสินทรัพย์, ระบบบัญชีเงินจริง, withdrawal/refund flow ที่ยังไม่ตกลง, dark theme และระบบ Undo รายการประจำ

## 2. วิธีให้ AI agents รับงาน

- เลือก task ที่ dependencies เสร็จแล้ว และ decision gate ที่เกี่ยวข้องมีข้อสรุป
- หนึ่ง agent รับผิดชอบหนึ่ง task ในขณะหนึ่ง; หาก task ใหญ่เกินหนึ่งชุดส่งมอบให้แตกเป็น `Txx.1`, `Txx.2` พร้อม dependency ก่อนเริ่ม
- อ่านแหล่งอ้างอิงของ task, contract และไฟล์จริงก่อนแก้ไข; path ในแผนปรับได้หลัง T02 โดยบันทึก mapping ให้ agent อื่นเห็น
- ใช้สถานะ `TODO → IN_PROGRESS → REVIEW → DONE`; ใช้ `BLOCKED` พร้อมเหตุผลและผู้ที่ต้องตัดสินใจเมื่อทำต่อไม่ได้จริง
- ช่อง checkbox หมายถึง DONE เท่านั้น ห้ามติ๊กเพียงเพราะสร้างไฟล์หรือ mock UI แล้ว
- ทุก handoff ระบุ task ID, ไฟล์ที่เปลี่ยน, พฤติกรรมที่ได้, คำสั่งตรวจและผลจริง, ข้อจำกัด และงานที่พร้อมทำต่อ
- ห้ามเปลี่ยน shared contract, schema หรือ dependency กลางระหว่างทำงานขนานโดยไม่แจ้ง integrator; แยก task แก้ contract เมื่อจำเป็น
- ห้ามใส่ข้อมูลเงินจริง secrets หรือ Access token ลง seed, screenshot, log หรือเอกสารส่งต่อ
- การ deploy production และ provisioning ทรัพยากรจริงเป็นงาน release ภายหลัง ต้องมี environment และสิทธิ์พร้อมก่อน; task นี้จัดทำแผนเท่านั้น

บทบาทเป็นข้อเสนอการแบ่งความรับผิดชอบ ไม่ใช่คำสั่งให้เริ่ม agents ตอนนี้:

| บทบาท             | พื้นที่รับผิดชอบ                                                         |
| ----------------- | ------------------------------------------------------------------------ |
| Integrator        | decisions, scaffold, shared contracts, migration integration และ release |
| Domain/Data agent | schema, month initialization, CRUD, metrics, recurring และ export        |
| UI agent          | tokens, components, pages และ responsive interactions                    |
| Validation agent  | ทดสอบกับ acceptance criteria, accessibility, runtime และรายงานหลักฐาน    |

รูปแบบ work packet เมื่อมอบหมาย:

```text
Task: Txx — ชื่องาน
Owner / Status: ... / IN_PROGRESS
Inputs: source sections + dependencies + decisions ที่เกี่ยวข้อง
Allowed files: ... (ตกลงขอบเขตไฟล์ก่อนทำงานขนาน)
Deliverable: ...
Acceptance: ใช้รายการใน task ด้านล่าง
Verification: คำสั่ง/ขั้นตอนจริงและผลลัพธ์
Handoff: changed files, known limits, next tasks
```

## 3. Decision gates

ตารางนี้เก็บประเด็นต้นทาง; สถานะล่าสุด: **D01–D05 ACCEPTED โดยผู้ใช้**, **D10 state ACCEPTED โดย Integrator**, D06–D07 ACCEPTED โดยผู้ใช้ใน Phase 2; D08 ACCEPTED โดยผู้ใช้ใน Phase 3, D10 charts ACCEPTED โดย Integrator; D09 ยัง OPEN ดูข้อสรุปและเจ้าของการตัดสินใจที่ [docs/decisions.md](docs/decisions.md)

| ID  | ประเด็นที่ต้องบันทึกข้อสรุป                                                                 | ฐาน/ข้อเสนอปัจจุบัน                                                                                                         | งานที่ต้องรอข้อสรุป             |
| --- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| D01 | ทิศทางภาพ A/B/C, ภาษา UI และ tokens                                                         | UX แนะนำ A, ภาษาไทย, light theme; ยังเป็นข้อเสนอ                                                                            | T11–T13, T15–T20                |
| D02 | เปลี่ยนชนิดหมวดหลังมีประวัติได้หรือไม่                                                      | UX เสนอล็อก expense/saving เมื่อมีรายการ                                                                                    | T08, T16                        |
| D03 | Archive: เพิ่มรายการย้อนหลัง/แก้หมวดเดิมได้แค่ไหน และจัดการ template ที่อ้างหมวดนั้นอย่างไร | เก็บข้อมูลเก่าและซ่อนหมวดจากเดือนใหม่แน่นอน; validation/template ยังต้องนิยาม                                               | T08–T10, T16, T25–T27           |
| D04 | เปลี่ยน default salary มีผลเมื่อไร; เดือนเว้นช่วงคัดลอกอย่างไร                              | UX เสนอ default มีผลเฉพาะเดือนยังไม่สร้าง และเดือนก่อนว่างเริ่มงบ 0; ไม่ข้ามไปเดือนล่าสุด                                   | T07, T09, T15, T17              |
| D05 | ขอบเขตจำนวนเงิน/โน้ต และ default date ของเดือนอื่น                                          | งบ/เงินเดือน/snapshot 0 ได้; transaction > 0 และโน้ต 500 ตัวอักษรเป็นข้อเสนอ ต้องตกลงเพดาน/ค่าติดลบ/วันที่เริ่มต้นที่แน่นอน | T04–T10, T13, T19, T28          |
| D06 | รายการประจำสร้างล่วงหน้าทั้งเดือนหรือถึงวันจริง                                             | Spec FR-6 ใช้ต้นเดือน แต่ข้อ 9 ยังถามไว้; หากล่วงหน้าต้องรวมยอดและติดป้าย future actual                                     | T25–T27, T31                    |
| D07 | การจำว่าเคยสร้าง/ลบ recurring และ template ที่เพิ่มกลางเดือนมีผลเมื่อไร                     | ต้องกันสร้างรายการที่ลบกลับมา; เสนอ generation ledger และนิยาม effective month                                              | T25–T27                         |
| D08 | ฐาน savings rate                                                                            | ใช้ C / (salary + extra) ตามสูตรปัจจุบัน; ไม่เพิ่มสวิตช์จนกว่าจะตกลง                                                        | T29–T32 ส่วน savings rate       |
| D09 | Backup อัตโนมัติ R2                                                                         | manual CSV/JSON อยู่ใน scope แน่นอน; R2/retention/Cron backup ยังไม่ยืนยัน                                                  | T35 เท่านั้น ไม่บล็อก T23–T24   |
| D10 | ไลบรารีกราฟและ state management                                                             | ยังไม่เลือก; ใช้ state เท่าที่จำเป็น และพิสูจน์ charts บน runtime เป้าหมาย                                                  | T02 ส่วน state, T30 ส่วน charts |

ไม่เพิ่ม requirement ว่าต้องใช้ dependency เวอร์ชันใดในเอกสารนี้ ให้ T02/T30 ตรวจ official documentation ปัจจุบันและ pin เวอร์ชันที่เข้ากัน ณ วันที่ implement

## 4. โครงสร้างเป้าหมายและ contract กลาง

โครงสร้างเสนอให้ T02 ยืนยันก่อนแบ่งงาน:

```text
src/app/                         # pages: month, transactions, trends, settings
src/components/ui/               # primitives และ states ร่วม
src/components/budget/           # UI งบ
src/components/transactions/     # UI รายการ
src/components/trends/           # charts และตาราง
src/lib/domain/                  # money, Bangkok dates, validation, metrics
src/lib/server/                  # Access, D1 services, queries, exports
src/db/                          # Drizzle schema และ connection
drizzle/                         # migrations
workers/                         # scheduled handler ถ้าต้องแยกจาก OpenNext
tests/                           # domain, D1 integration, user flows
docs/                            # decisions, contracts, setup และ release evidence
```

กติกาที่ทุก agent ใช้ร่วมกัน:

1. จำนวนเงินผ่าน boundary เป็น integer satang; parse decimal จาก string โดยไม่อาศัย floating point คูณแล้วปัดแบบคลุมเครือ และตรวจ safe integer/range
2. วันที่รายการเป็น calendar date `YYYY-MM-DD`; month `YYYY-MM` ต้องได้จากวันนั้น; เวลาระบบตีความ Asia/Bangkok และปี UI ใช้ ค.ศ. ตามข้อเสนอ UX ที่ยืนยัน
3. `transactions.type=expense` ครอบคลุมทั้งหมวด expense และ saving ตาม schema เดิม; แยกความหมายด้วย category.kind ไม่สร้าง type saving ใหม่โดยไม่แก้ contract
4. รายได้ category เป็น null และมี income_kind; เดือนหนึ่งมี salary ได้หนึ่ง record; extra ได้หลาย record แม้เงินเดือนเป็น 0 ก็ต้องรู้ว่าเดือนถูก initialize แล้ว
5. S = expense-category actual; C = saving-category actual; I = salary + extra; V = snapshot แยกจาก C; ยอดรวมที่บันทึก S+C ห้ามเรียกว่า S
6. unallocated อ้าง salary ของเดือนที่เลือก − budget ทุกหมวด; รายได้เสริมไม่เปลี่ยนฐานเงียบ ๆ และค่าติดลบไม่บล็อก save
7. ไม่มีข้อมูล, มีข้อมูลยอด 0 และ failed loading ต้องเป็นคนละสถานะ; หารด้วย 0 หรือขาดฐานแสดง N/A
8. Server เป็นผู้ตรวจ validation, Access และ invariant; UI validation ช่วยผู้ใช้แต่ไม่แทน server validation
9. เลือก Route Handlers หรือ Server Actions ให้ชัดใน T03; mutation/export ทุกทางต้องผ่าน guard; ไม่สร้าง public Cron HTTP route เพื่อหลบ Access
10. GET สำหรับอ่านข้อมูลไม่ควรเป็น mutation ที่ถูก prefetch แล้วสร้างเดือนโดยบังเอิญ ให้กำหนด operation สำหรับ lazy ensure-month ชัดเจนและเรียกก่อน query หลังผู้ใช้เปิดเดือน
11. ใช้ month initialization record หรือกลไกเทียบเท่าเพื่อแยกเดือนที่ยังไม่สร้างกับเดือนที่มีข้อมูล 0 และป้องกัน copy/salary กลับมาหลังถูกแก้เป็น 0
12. Retry หลัง response สูญหายต้องไม่สร้าง transaction ซ้ำ; นิยาม mutation key และผล replay ใน T03 และพิสูจน์ persistence ตาม runtime จริง

## 5. Phase 0 — Decisions และ foundation

### [x] T01 — สรุป decisions ที่มีผลต่อ MVP

- Status: DONE · ตรวจรับและ handoff: [Phase 0 verification](docs/phase-0-verification.md)

- Owner: Integrator · Depends: ไม่มี · Source: Spec ข้อ 9; UX ข้อ 2, 10
- งานย่อย: บันทึก D01–D05 ใน `docs/decisions.md`; แยกข้อที่เป็น requirement/ข้อเสนอ; ระบุผู้ตัดสินใจและเหตุผล; คง D06–D10 ที่ยังไม่ถึง phase เป็น OPEN ได้
- ส่งมอบ: decision log ที่เชื่อมกลับ task และเอกสารต้นทาง
- ตรวจรับ: ส่วนที่ยังไม่ตกลงมี owner และขอบเขตงานที่รอชัดเจน; ไม่อ้างว่าผู้ใช้อนุมัติข้อเสนอแล้ว

### [x] T02 — สร้าง application scaffold และคำสั่งพัฒนา

- Status: DONE · ตรวจรับและ handoff: [Phase 0 verification](docs/phase-0-verification.md)

- Owner: Integrator · Depends: ไม่มี; D10 เฉพาะ state strategy · Source: Spec ข้อ 3
- งานย่อย: Next.js App Router + TypeScript + OpenNext Cloudflare; เลือก package manager/lockfile; pin เวอร์ชันที่รองรับกัน; สร้าง scripts dev/build/typecheck/lint/test/preview; เลือก minimal state strategy; env example ไม่มี secrets; ยืนยัน path ownership
- ส่งมอบ: scaffold, lockfile, setup instructions และ Wrangler/OpenNext config เริ่มต้น
- ตรวจรับ: clean install, dev และ build/Workers preview ผ่าน; ยังไม่ต้องสร้าง feature; runtime ใช้ D1 binding ได้โดยไม่พึ่ง Node API ที่ Workers ไม่รองรับ

### [x] T03 — นิยาม shared contracts และ test harness

- Status: DONE · ตรวจรับและ handoff: [Phase 0 verification](docs/phase-0-verification.md)

- Owner: Integrator · Depends: T02 · Source: Spec ข้อ 4–8; UX ข้อ 5, 8
- งานย่อย: types/validation/error shape; เลือก server boundary; นิยาม month preparation, filtered totals, invalidation, mutation key/replay และ pagination เฉพาะถ้าจำเป็น; ตั้ง domain tests, local D1 integration และ browser flow harness
- ส่งมอบ: `docs/contracts.md`, shared types, fixtures แยกจาก production และ harness ที่รันได้
- ตรวจรับ: server/UI ใช้ contract เดียว; null/N/A ไม่ถูกเปลี่ยนเป็น 0; กำหนดขอบเขต idempotency กรณี retry และ error ชัดเจน

### [x] T04 — Money และ Bangkok calendar utilities

- Status: DONE · ตรวจรับและ handoff: [Phase 0 verification](docs/phase-0-verification.md)

- Owner: Domain/Data · Depends: T03; D05 · Source: Spec ข้อ 4, 7–8; UX ข้อ 5.3, 7.2
- งานย่อย: parse/format satang; month validation/previous month; leap year และ clamp วัน 1–31; Bangkok current date; date-to-month; formatting ไทย/ค.ศ.
- ส่งมอบ: `src/lib/domain/` utilities และ boundary tests
- ตรวจรับ: 0.01 บาท, ทศนิยมเกิน 2 หลัก, invalid input, safe integer limit, ก.พ. 28/29, ข้ามปี และเวลา UTC ที่ต่างวันกับ Bangkok ถูกต้อง; ไม่มี floating point drift

### [x] T05 — D1 schema และ initial migrations

- Status: DONE · ตรวจรับและ handoff: [Phase 0 verification](docs/phase-0-verification.md)

- Owner: Domain/Data · Depends: T03, T04; D02–D05 ในส่วนที่กระทบ schema · Source: Spec ข้อ 7
- งานย่อย: categories, budgets, transactions, recurring_templates, portfolio_snapshots, settings; FK/check constraints; unique budget/category/month, snapshot/month, recurring-template/month; index transactions(month, category_id); enforce salary/month; เพิ่ม initialization/mutation records ตาม contract
- ส่งมอบ: Drizzle schema, migrations และ local DB commands; ถ้าปรับ schema จาก Spec ต้องมีเหตุผลใน decision log
- ตรวจรับ: migrate DB ว่างผ่าน; duplicate และ invalid relation ถูกปฏิเสธ; recurring unique ยอมให้ manual transaction หลายรายการ; saving mapping ถูกต้อง; DB fixtures ไม่ปะปน production

### [x] T06 — Cloudflare Access guard และ protected runtime

- Status: DONE · ตรวจรับและ handoff: [Phase 0 verification](docs/phase-0-verification.md)

- Owner: Integrator · Depends: T02, T03 · Source: Spec ข้อ 3
- งานย่อย: ตรวจ Cf-Access-Jwt-Assertion signature/JWKS, issuer, audience, expiry และ policy ผู้ใช้คนเดียว; guard page/data/mutation/export; local test strategy แยกจาก production; ปิด workers.dev หรือป้องกันทุก hostname ที่เข้าถึงได้
- ส่งมอบ: guard, env/binding documentation และ security integration checks
- ตรวจรับ: JWT ไม่มี/ปลอม/หมดอายุ/issuer หรือ audience ผิดเข้าไม่ได้; valid allowed identity เข้าได้; hostname อื่นไม่ bypass; production ไม่มี dev bypass; ไม่ log token

## 6. Phase 1 — MVP: เดือน งบ รายได้ และรายการ

### [x] T07 — Settings service สำหรับเงินเดือนตั้งต้น

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: Domain/Data · Depends: T04–T06; D04–D05 · Source: FR-3, FR-10
- งานย่อย: อ่าน/แก้ default salary; อ่าน currency/timezone แบบคงที่; แยก default ออกจาก salary รายเดือน
- ส่งมอบ: protected settings operations และ tests
- ตรวจรับ: 0 ใช้ได้ตาม decision; เปลี่ยน default ไม่แก้ข้อมูลเดือนที่ initialize แล้ว; THB/Bangkok ไม่กลายเป็น feature หลายสกุลเงิน

### [x] T08 — Categories service และกฎประวัติ

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: Domain/Data · Depends: T05, T06; D02–D03 · Source: FR-1; UX ข้อ 5.6, 10
- งานย่อย: เพิ่ม/เปลี่ยนชื่อ/เรียง/Archive; validation kind; ตรวจ references ก่อนลบหรือเปลี่ยนชนิด; กำหนดการคืน archived history ใน query; จัดการ template ตาม D03
- ส่งมอบ: category operations และ tests ที่มี historical data
- ตรวจรับ: หมวดมี transaction ลบจริงไม่ได้; archived category ยัง join ข้อมูลย้อนหลังได้และไม่เติมเดือนใหม่; ไม่ทำงบ/template หายจากการลบหมวด; เปลี่ยนชื่อกระทบประวัติตาม schema ที่ตกลง

### [x] T09 — Initialize เดือนและคัดลอกงบอย่างปลอดภัย

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: Domain/Data · Depends: T07, T08; D04 · Source: FR-2–FR-4; UX ข้อ 6, 10
- งานย่อย: ensure-month operation; copy งบ active จากเดือนก่อนปฏิทิน; default salary หนึ่งก้อน; initialization marker; นิยาม D1 atomicity/retry สำหรับการสร้างบางส่วน; แยก hook recurring สำหรับ Phase 2
- ส่งมอบ: month service และ concurrent initialization tests
- ตรวจรับ: เปิดเดือนซ้ำ/พร้อมกันไม่ซ้ำและไม่เขียนทับงบที่แก้แล้ว; ไม่มี carryover; salary 0 ไม่ถูกเติมกลับ; เดือนเว้นช่วงตาม D04; failure กลางทาง retry ได้โดยไม่ทับข้อมูลเดิม

### [x] T10 — Budgets, income และ transactions operations

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: Domain/Data · Depends: T03–T09; D03, D05 · Source: FR-3–FR-5
- งานย่อย: batch save งบเดือน; แก้ salary เดิม; CRUD extra/expense/saving; derive month จาก occurred_on; list/filter เดือน/หมวด/ประเภทและ stable sort; retry key; reconcile ยอดทั้งเดือนเมื่อย้ายวันข้ามเดือน
- ส่งมอบ: protected operations/query adapters และ D1 integration tests
- ตรวจรับ: งบเกิน salary บันทึกได้; filter totals ตรงข้อมูลที่กรองและแยก I/S/C; salary ไม่ซ้ำ; income ไม่มี category; kind/category สอดคล้อง; edit/delete ไม่กระทบเดือนอื่นโดยไม่ตั้งใจ; retry ไม่สร้าง duplicate; batch save ไม่ค้างครึ่งชุด

### [x] T11 — Design tokens และ typography

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: UI · Depends: T02; D01 · Source: UX ข้อ 7
- งานย่อย: สีตามบทบาท spacing radius type; self-host Noto Sans Thai weights ที่ใช้จริงพร้อม fallback; tabular numerals; reduced motion; ระบุ control/focus contrast
- ส่งมอบ: global styles/tokens และหน้าหรือ fixture แสดง state ที่ใช้ตรวจ
- ตรวจรับ: ค่าสอดคล้องทิศทางที่ยืนยัน; ไทยอ่านง่าย; normal text contrast ≥4.5:1 และ control/focus ≥3:1; ไม่ถือว่าผ่านทั้งแอปจนกว่าจะตรวจ T22/T33

### [x] T12 — UI primitives และ feedback states

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: UI · Depends: T03, T11 · Source: UX ข้อ 7.4, 8–9
- งานย่อย: field/button, ConfirmDialog, InlineNotice, EmptyState, skeleton/error; live region; focus trap/return; labels และ field errors
- ส่งมอบ: `src/components/ui/` พร้อม default/disabled/loading/error ที่ใช้จริง
- ตรวจรับ: keyboard ใช้ได้; submit ผิด focus ไปช่องแรก; destructive dialog ระบุรายการ; error ไม่พึ่ง toast; loading ไม่แสดงยอด 0 แทนข้อมูลที่ยังไม่มา

### [x] T13 — MoneyInput, DateField, CategorySelect และ EntryPanel

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: UI · Depends: T04, T12; D05 · Source: UX ข้อ 5.3, 7.4
- งานย่อย: decimal keyboard/caret; date validation; filter category ตาม kind; desktop side panel/mobile full page; draft dirty state และ cross-month notice
- ส่งมอบ: shared entry components ที่รับ contract โดยไม่ผูก mock data
- ตรวจรับ: ทศนิยม 2 หลักไม่เสียค่า; Thai IME ใช้ได้; keyboard/safe area ไม่บัง save; เปลี่ยนประเภทล้างหมวดที่ใช้ไม่ได้พร้อมแจ้ง; close draft มีการตัดสินใจก่อนทิ้ง

### [x] T14 — Monthly summary query และ domain totals

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: Domain/Data · Depends: T09, T10 · Source: FR-4, FR-8(3); Spec ข้อ 6; UX ข้อ 4
- งานย่อย: query งบ/actual รายหมวด; expense/saving totals; salary/extra; unallocated; remaining/over และ budget percentage; recent transactions
- ส่งมอบ: summary service/read model และ formula tests
- ตรวจรับ: S ไม่รวม saving/income; saving เกินแผนไม่ถูกจัดเป็นรายจ่ายเกินงบ; budget 0 ไม่หาร 0; unknown month ต่างจาก initialized month ที่ยอด 0

### [x] T15 — AppShell, routes และบริบทเดือนร่วม

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: UI · Depends: T03, T06, T09, T12; D01, D04 · Source: UX ข้อ 3, 6
- งานย่อย: `/month?month=YYYY-MM`, `/transactions?month=YYYY-MM`, `/trends`, `/settings`; desktop sidebar/mobile bottom nav; MonthPicker; selected month/query params; ensure-month ก่อน query
- ส่งมอบ: responsive navigation และ protected page shell
- ตรวจรับ: Back/Forward คง context; link หมวดพกเดือน/หมวด; current-month shortcut; stale request ไม่แสดงยอดเดือนเก่าใต้ชื่อเดือนใหม่; initialization error retry ได้โดยไม่ทิ้ง draft

### [x] T16 — Settings UI และจัดการหมวด

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: UI · Depends: T07, T08, T12, T15; D02–D03 · Source: FR-1, FR-10; UX ข้อ 5.6
- งานย่อย: default salary form; THB/timezone อ่านอย่างเดียว; category CRUD/archive; move up/down; archived badge และ explanatory copy
- ส่งมอบ: settings ส่วนทั่วไป/หมวด เชื่อม service จริง
- ตรวจรับ: reorder ใช้ keyboard/mobile ได้; backend error คง draft; archive ไม่ลบประวัติ; category kind restrictions สอดคล้อง server; เปลี่ยน default ไม่ทำให้ UI เดือนเก่าดูเหมือนเปลี่ยน salary

### [x] T17 — First-use flow

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: UI · Depends: T09, T15, T16 · Source: UX ข้อ 6
- งานย่อย: Access → salary → categories → budget → month; sample categories เลือกได้ก่อนสร้าง; ข้ามงบได้; รองรับ interrupted setup
- ส่งมอบ: first-use flow บน DB ว่าง
- ตรวจรับ: ไม่มีรายการ/snapshot สมมติใน production; salary 0 และข้ามงบยังเพิ่มรายการได้; reload setup ไม่สร้างข้อมูลซ้ำ

### [x] T18 — Budget editor และหน้าเดือน

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: UI · Depends: T10, T12, T14, T15, T17 · Source: FR-2, FR-4, FR-8(3); UX ข้อ 5.1–5.2
- งานย่อย: MetricSummary, BudgetRow/Progress; desktop inline/mobile whole-month form; draft totals; saving แยกส่วน; income summary และ recent list
- ส่งมอบ: `/month` ที่ใช้ข้อมูลจริงและบันทึกงบได้
- ตรวจรับ: เห็นรายจ่าย/งบเหลือ/เก็บลงทุนตั้งแต่ส่วนแรก; รายได้เสริมไม่เปลี่ยน unallocated; เกินเงินเดือนบันทึกต่อได้; saving เกินแผนไม่แดง; dirty draft ก่อนเปลี่ยนเดือน; เดือนเก่าแก้ได้

### [x] T19 — เพิ่ม/แก้รายการและรายได้เดือน

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: UI · Depends: T10, T13, T15, T18 · Source: FR-3, FR-5; UX ข้อ 5.3
- งานย่อย: expense/saving/extra form; salary แก้ผ่านส่วนรายได้; cross-month confirmation; pending/retry; invalidate summary/list/source และ destination month หลังแก้วัน
- ส่งมอบ: entry flow จากหน้าต้นทางในหนึ่งการกด
- ตรวจรับ: ข้อมูลผิดไม่หาย; response สูญหาย retry ไม่ซ้ำ; เปลี่ยนเดือนของรายการแจ้งก่อน save; กลับหน้าต้นทางคง filter; ไม่สร้าง salary ผ่านฟอร์ม extra

### [x] T20 — Transaction list, filters และ delete

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: UI · Depends: T10, T12, T15, T19 · Source: FR-5; UX ข้อ 5.4
- งานย่อย: desktop table/mobile list; filter เดือน/ประเภท/หมวดเดียว; separate totals I/S/C; stable ordering; edit/detail; confirm delete
- ส่งมอบ: `/transactions` เชื่อมข้อมูลจริงและ query parameters
- ตรวจรับ: no-data กับ no-filter-results ต่างกัน; เปลี่ยนประเภทไม่ค้างหมวดที่ใช้ไม่ได้; ลบแล้ว list/summary อัปเดต; ไม่ต้อง swipe เพื่อเข้าถึง action; archived history ยังค้นเจอ

### [x] T21 — MVP domain และ D1 regression gate

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: Validation · Depends: T06–T10, T14 · Source: Spec FR-1–FR-5, ข้อ 6–8
- งานย่อย: ตรวจ invariant และ tests จาก domain tasks; เพิ่มเฉพาะช่องว่างที่เสี่ยง เช่น concurrent init, cross-month edit, lost-response retry และ historical archive
- ส่งมอบ: ผลตรวจพร้อมคำสั่งจริงและ bug tasks หากพบ
- ตรวจรับ: constraints, totals, salary uniqueness, date boundaries และ idempotency ผ่านกับ local D1; ไม่ใช้ mock อย่างเดียวเป็นหลักฐาน

### [x] T22 — MVP end-to-end และ responsive gate

- Status: DONE · ตรวจรับและ handoff: [Phase 1 verification](docs/verification.md)

- Owner: Validation · Depends: T11–T21 · Source: UX ข้อ 6, 8–9, 11
- งานย่อย: first use → budget → income → expense/saving → filter/edit/delete → เปิดเดือนใหม่/ย้อนหลัง; error/retry/session expiry; visual desktop/mobile และ keyboard
- ส่งมอบ: MVP evidence ใน `docs/verification.md` และชุดภาพไม่มีข้อมูลจริง
- ตรวจรับ: flow หลักผ่านบน Workers preview; 360/390/768/1024/1440px; 200% zoom และ 320 CSS px reflow; ไม่ horizontal scroll ทั้งหน้า; keyboard ไม่บัง action; ปัญหาที่ขัด flow ปิดก่อนจบ MVP

## 7. Phase 2 — Export, recurring และ snapshot

### [x] T23 — Manual export service

- Status: DONE · ตรวจรับและ handoff: [Phase 2 verification](docs/phase-2-verification.md)

- Owner: Domain/Data · Depends: T05, T06, T10 · Source: FR-9; PRODUCT Constraints
- งานย่อย: CSV transactions/budgets/snapshots/categories แยกไฟล์; JSON ทั้งระบบรวม settings และ recurring templates; ระบุ schema version, exported_at/timezone และหน่วย satang; consistent read strategy; quote CSV/UTF-8 ไทย และป้องกันสูตรจาก field ข้อความ
- ส่งมอบ: protected download operations และ export fixtures
- ตรวจรับ: ครบทุกเดือน; JSON ครบทุกตารางที่จำเป็นรวม records เสริมตาม schema จริง; CSV comma/quote/newline/ไทยเปิดได้; ไม่มีข้อมูล auth/secrets; ไม่เพิ่ม import/restore

### [x] T24 — Export UI และ download feedback

- Status: DONE · ตรวจรับและ handoff: [Phase 2 verification](docs/phase-2-verification.md)

- Owner: UI · Depends: T16, T23 · Source: UX ข้อ 5.6, 8
- งานย่อย: เลือก CSV 4 ตาราง/JSON; loading/retry; ชื่อไฟล์วันที่ Bangkok; ข้อความทุกเดือนและไม่มี auto backup หากยังไม่ทำ
- ส่งมอบ: Settings → ส่งออกข้อมูล
- ตรวจรับ: download ผ่าน protected route; กดซ้ำระหว่าง pending ไม่เริ่มซ้ำ; error ไม่แสดงว่าสำรองสำเร็จ; `mymoney-backup-YYYY-MM-DD.json` ได้ข้อมูลจริงครบ

### [x] T25 — Recurring decisions, schema extension และ templates service

- Status: DONE · ตรวจรับและ handoff: [Phase 2 verification](docs/phase-2-verification.md)

- Owner: Integrator + Domain/Data · Depends: T05, T08–T10, T22; D03, D06–D07 · Source: FR-6; UX ข้อ 10
- งานย่อย: ปิด decisions รอบ recurring; นิยาม effective month/version ของ template; generation ledger หรือกลไกเทียบเท่า; migrations; CRUD templates; archive interactions
- ส่งมอบ: updated contracts/schema, template operations และ migration proof
- ตรวจรับ: กำหนดชัดว่าแก้ template กลางเดือนมีผลต่อเดือนที่ยังไม่เปิดอย่างไร; ledger จำ template/month ที่เคยสร้างและถูกลบได้; migration คงข้อมูล MVP

### [x] T26 — Recurring generation, lazy fallback และ Cron

- Status: DONE · ตรวจรับและ handoff: [Phase 2 verification](docs/phase-2-verification.md)

- Owner: Domain/Data · Depends: T04, T09, T25 · Source: FR-6; Spec ข้อ 8; UX ข้อ 10
- งานย่อย: shared generation service สำหรับ lazy/Cron; day clamp; D1 atomic ledger+transaction; deleted transaction ไม่ย้อนสร้าง; scheduled handler ที่เข้าถึง D1; ตั้ง UTC Cron ให้ตรงต้นเดือน Bangkok และใช้ scheduled timestamp
- ส่งมอบ: generation service, scheduled handler/config และ concurrency tests
- ตรวจรับ: Cron+lazy วิ่งพร้อมกันได้หนึ่งรายการต่อ template/month; ลบ/แก้ actual แล้ว retry ไม่คืนของเดิม; template edit ไม่แก้ actual ที่สร้างแล้ว; ก.พ./วัน 31 ถูกต้อง; failure ระหว่าง ledger กับ transaction กู้ retry ได้; Cron ไม่พึ่ง browser Access JWT

### [x] T27 — Recurring management UI และ actual badges

- Status: DONE · ตรวจรับและ handoff: [Phase 2 verification](docs/phase-2-verification.md)

- Owner: UI · Depends: T19, T20, T25, T26 · Source: UX ข้อ 5.3–5.6, 10
- งานย่อย: template form/active toggle/date preview; recurring badge; edit-instance notice; future actual count/amount หาก D06 เลือกล่วงหน้า; ปรับ month summary copy
- ส่งมอบ: Settings → รายการประจำ และ UI actual ที่เชื่อม service
- ตรวจรับ: toggle/แก้ template ไม่เปลี่ยน actual เดิม; ลบ instance แล้วกลับหน้าไม่ฟื้น; รายการอนาคตรวมในยอดและมีคำอธิบายตรง D06; ไม่ใช้คำว่า “ใช้ถึงวันนี้” หากมียอดล่วงหน้า

### [x] T28 — Portfolio snapshot service และ form

- Status: DONE · ตรวจรับและ handoff: [Phase 2 verification](docs/phase-2-verification.md)

- Owner: Domain/Data + UI · Depends: T04–T06, T12, T15, T22; D05 · Source: FR-7; UX ข้อ 5.5
- งานย่อย: upsert snapshot หนึ่งค่าต่อเดือน; note; SnapshotForm; entry ใน `/trends` และ shortcut จาก `/month`; missing state
- ส่งมอบ: บันทึก/แก้ snapshot ด้วยข้อมูลจริงก่อนมีกราฟเต็ม
- ตรวจรับ: snapshot 0 ต่างจากยังไม่บันทึก; concurrent save ไม่สร้างเดือนซ้ำ; แก้ V ไม่เปลี่ยน C; แสดงเดือนและหน่วยชัดเจน

### [x] T29 — Phase 2 integration gate

- Status: DONE · ตรวจรับและ handoff: [Phase 2 verification](docs/phase-2-verification.md)

- Owner: Validation · Depends: T22–T28 · Source: FR-6–FR-9 เฉพาะส่วน Phase 2
- งานย่อย: ทดสอบ recurring race/delete/edit/effective-month, scheduled timezone, snapshot และ exports หลัง migrations; ตรวจ export รวม generation state ที่เพิ่มใหม่
- ส่งมอบ: evidence และ fixture snapshot หลัง migration
- ตรวจรับ: ข้อมูล MVP ไม่เสีย; manual export ครบ; auth ครอบ downloads; recurring ไม่ซ้ำ/ไม่ฟื้น; snapshot ไม่ปะปนกับ saving actual

## 8. Phase 3 — แนวโน้มและ dashboard

### [x] T30 — เลือก chart library และสร้าง ChartWithTable

- Status: DONE · ตรวจรับและ handoff: [Phase 3 verification](docs/phase-3-verification.md)

- Owner: UI · Depends: T11, T12, T22; D10 charts · Source: Spec ข้อ 9; UX ข้อ 5.5
- งานย่อย: เปรียบเทียบตัวเลือกเท่าที่จำเป็น; พิสูจน์ SSR/Workers build, bundle impact, Thai tooltip, touch/keyboard; ทำ bar/line primitive พร้อม data table
- ส่งมอบ: decision D10 และ ChartWithTable reusable component
- ตรวจรับ: ไม่พึ่ง hover อย่างเดียว; bar เริ่ม 0; units/legend/line pattern ชัด; missing snapshot เป็น gap; ไม่มี dual axis/donut สำหรับเทียบหลายเดือน

### [x] T31 — Historical metrics service

- Status: DONE · ตรวจรับและ handoff: [Phase 3 verification](docs/phase-3-verification.md)

- Owner: Domain/Data · Depends: T14, T26, T28, T29; D06, D08 · Source: FR-8; Spec ข้อ 6; UX ข้อ 5.5
- งานย่อย: 12 เดือนและรายปี ม.ค.–ธ.ค.; S/C/I/V รายเดือน; category budget vs actual; MoM; savings rate; portfolio growth ทั้งสองสูตร; อ่านเดือนก่อนช่วงที่เลือกเพื่อใช้ baseline
- ส่งมอบ: metrics service และ formula tests
- ตรวจรับ: MoM=(S−Sprev)/Sprev; savings=C/I; growth=(V−Vprev)/Vprev; adjusted=(V−Vprev−C)/Vprev; baseline 0/ขาดเป็น N/A; ไม่ข้ามเดือนที่ snapshot หาย; range savings ใช้ ΣC/ΣI หากแสดง; query history ไม่ initialize เดือนว่างโดยอัตโนมัติ

### [x] T32 — Trends page และ metric explanations

- Status: DONE · ตรวจรับและ handoff: [Phase 3 verification](docs/phase-3-verification.md)

- Owner: UI · Depends: T27, T28, T30, T31 · Source: FR-8; UX ข้อ 5.5
- งานย่อย: 2 tabs ใช้จ่าย/เงินเก็บและพอร์ต; 12 เดือน/เลือกปี; category selector; charts+tables; baseline/สูตร disclosure; เชื่อม snapshot form
- ส่งมอบ: `/trends` ข้อมูลจริงครอบ FR-8(1)–(6)
- ตรวจรับ: ช่วงเวลาตรงหัวเรื่อง; ปีแรก/ปีว่างไม่แต่งข้อมูล; savings แสดงฐาน I; เดือนยังไม่สิ้นสุดมีข้อความ; adjusted growth บอกข้อจำกัดเงินถอน/เวลาใส่เงินและไม่อ้างว่าเป็นผลตอบแทนแม่นยำ

### [x] T33 — Full-product UX, accessibility และ regression gate

- Status: DONE · ตรวจรับและ handoff: [Phase 3 verification](docs/phase-3-verification.md)

- Owner: Validation · Depends: T24, T27–T32 · Source: UX ข้อ 7–9, 11
- งานย่อย: ตรวจทุกหน้าและ states บนอุปกรณ์เป้าหมาย; keyboard/focus/contrast/live region/reduced motion; Thai IME, long labels/notes, หลักสิบล้าน/สตางค์, หมวดมาก, empty year; network failure/session expiry; ตรวจสูตรจาก fixture กลาง
- ส่งมอบ: verification report, visual evidence และ `DESIGN.md` บันทึก tokens/components ที่ render ใช้จริง
- ตรวจรับ: ผ่านเกณฑ์ T22 ทั้งแอป; กราฟทุกตัวมีตาราง; ไม่มีข้อมูลเก่าใต้ช่วงใหม่; pending/error ไม่ทำ draft หาย; ปิด bugs ที่เปลี่ยนยอดเงิน ทำข้อมูลซ้ำ/หาย หรือทำ flow หลักใช้ไม่ได้

## 9. Release และงานมีเงื่อนไข

### [ ] T34 — Deployment preparation และ release verification

- Status: IN_PROGRESS · ผู้ใช้อนุญาต deploy MVP หลัง Phase 1 · remote D1 migrations และ Worker deployment สำเร็จ; Phase 2 migrate/deploy พร้อม Cron แล้ว, public routing ผ่าน Access และ authenticated health สำเร็จ; รายละเอียด [deployment](docs/deployment.md). Full-product dependencies ยังคงรอ Phase 2/3

- Owner: Integrator · Depends: T06, T26, T29, T33 · Source: Spec ข้อ 3; UX ข้อ 11
- งานย่อย: จัดทำ Cloudflare bindings/env/Access policy/Cron checklist; migration order และ backup ก่อน migrate; staging preview; วิธีตรวจ build/deploy และ recovery; document production setup โดยไม่เก็บ secrets
- ส่งมอบ: deployment config, `docs/deployment.md`, release verification และคำสั่งที่ผู้มีสิทธิ์ใช้ได้
- ตรวจรับ: build/preview บน runtime จริงผ่าน; migration บน DB เดิมผ่าน; scheduled handler+lazy ทำงาน; Access ทุก hostname; ตรวจ totals/export หลัง deployment เมื่อมี environment พร้อม; แยก “เตรียมพร้อม” จาก “deploy แล้ว” ตามหลักฐานจริง
- ข้อจำกัด: หากยังไม่มี Cloudflare account/bindings หรือ authorization ให้ส่งมอบส่วน preparation และระบุ external validation ที่รอ ห้ามติ๊ก DONE ทั้ง task ก่อนครบเงื่อนไขที่ตกลงสำหรับ release

### [ ] T35 — Optional: automatic backup ไป R2

- Owner: Domain/Data + Integrator · Depends: T23, T26, T34; D09 ต้องยืนยันให้ทำ · Source: Spec ข้อ 9
- งานย่อยเมื่อได้รับข้อสรุป: R2 binding; backup schedule Bangkok/UTC; versioned JSON เดียวกับ manual export; retention/access/failure policy; safe retry และ operation evidence
- ส่งมอบ: scheduled backup และเอกสารวิธีดาวน์โหลดไฟล์สำรอง
- ตรวจรับ: backup อ่านได้และครบทุกเดือน/ตาราง; retry ไม่สร้างไฟล์เสีย/ทับผิดเดือน; bucket ไม่ public; UI ไม่อ้างสำเร็จก่อนมีหลักฐาน; ไม่เพิ่ม import/restore
- ถ้าไม่เลือกทำ: บันทึก `NOT_SELECTED` พร้อม decision D09 และไม่นับเป็นงานค้างของ core release; ไม่สร้าง R2 resource

## 10. ลำดับงานและการทำงานขนาน

นี่เป็นแนวทางจัด queue หลัง dependencies พร้อม ไม่ใช่ให้เริ่มทุก task พร้อมกัน

| ช่วง         | สาย Integrator/Domain                | สาย UI                                   | งานตรวจ/จุดรวม                  |
| ------------ | ------------------------------------ | ---------------------------------------- | ------------------------------- |
| เริ่ม        | T01 และ T02 ทำแยกไฟล์ได้ → T03       | อ่าน UX และเตรียมรายการ states           | ยืนยัน contracts/path ownership |
| Foundation   | T04 → T05; T06 ทำขนาน T04–T05        | T11 → T12 → T13 หลัง gates ที่เกี่ยวข้อง | build/preview และ auth proof    |
| MVP services | T07/T08 → T09 → T10 → T14            | T15 หลัง T09; T16 → T17                  | T21 หลัง services พร้อม         |
| MVP pages    | แก้เฉพาะ integration issues          | T18 → T19 → T20                          | T22 เป็น MVP gate               |
| Phase 2      | T23; T25 → T26; T28 ตามไฟล์ที่แยกได้ | T24 หลัง T23; T27 หลัง T26; UI ส่วน T28  | T29 รวมทุก feature              |
| Phase 3      | T31 หลังข้อมูล Phase 2 พร้อม         | T30 ทำระหว่าง Phase 2 ได้หลัง T22 → T32  | T33                             |
| Release      | T34                                  | แก้เฉพาะข้อพบจาก gate                    | T35 เฉพาะเลือกทำ                |

ไฟล์ที่ห้าม agents แก้พร้อมกันโดยไม่มี owner: `package.json`, lockfile, Wrangler/OpenNext config, schema และ migrations, shared contracts, global styles, `task.md` และ decision log ให้ integrator รวมการเปลี่ยนแปลงเหล่านี้

## 11. Requirement coverage

| ความต้องการ                             | Tasks หลัก                               | หลักฐานตรวจรับ                        |
| --------------------------------------- | ---------------------------------------- | ------------------------------------- |
| FR-1 หมวด                               | T05, T08, T16                            | T21–T22; T29 สำหรับ recurring/archive |
| FR-2 เดือน/คัดลอก                       | T04, T09, T15, T18                       | T21–T22                               |
| FR-3 รายได้                             | T07, T09–T10, T16–T19                    | T21–T22                               |
| FR-4 งบ                                 | T10, T14, T18                            | T21–T22                               |
| FR-5 รายการ                             | T10, T13, T19–T20                        | T21–T22                               |
| FR-6 รายการประจำ                        | T25–T27                                  | T29, T33–T34                          |
| FR-7 Snapshot                           | T28                                      | T29, T31, T33                         |
| FR-8(1) แนวโน้มรายจ่าย/MoM              | T30–T32                                  | T31 formula tests, T33                |
| FR-8(2) แนวโน้มรายหมวด                  | T30–T32                                  | T33                                   |
| FR-8(3) จริงเทียบงบ บาท/% รายหมวดและรวม | T14, T18, T31–T32                        | T21–T22, T33                          |
| FR-8(4) Portfolio growth                | T28, T31–T32                             | T31 formula tests, T33                |
| FR-8(5) Savings rate                    | T31–T32                                  | D08, T33                              |
| FR-8(6) 12 เดือน/รายปี                  | T31–T32                                  | T33                                   |
| FR-9 Export/backup ด้วยมือ              | T23–T24                                  | T29, T33                              |
| FR-10 Settings                          | T07–T08, T16, T25, T27                   | T22, T29, T33                         |
| Access JWT/Workers/D1                   | T02, T05–T06, T26, T34                   | runtime/auth/migration evidence       |
| Responsive/accessibility                | T11–T13, T15–T20, T24, T27–T28, T30, T32 | T22, T33                              |
| Automatic R2 backup (optional)          | T35                                      | D09 และ backup evidence ถ้าเลือกทำ    |

## 12. Fixture กลางสำหรับตรวจยอด

ใช้ข้อมูลสมมติจาก UX ข้อ 4 ใน tests เท่านั้น ไม่ seed ลง production โดยอัตโนมัติ:

| ค่า                                           |                    ผลที่ต้องได้ |
| --------------------------------------------- | ------------------------------: |
| Salary / extra / I                            |     50,000 / 5,000 / 55,000 บาท |
| Expense budget / saving budget / total budget |    33,000 / 15,000 / 48,000 บาท |
| S / C / recorded total                        |    27,500 / 15,000 / 42,500 บาท |
| Expense remaining / total budget remaining    |               5,500 / 5,500 บาท |
| Unallocated เทียบ salary                      |                       2,000 บาท |
| Savings rate                                  |        27.2727…% → 27.3% ที่ UI |
| Sprev=30,000 → S=27,500                       |           MoM −8.3333…% → −8.3% |
| Vprev=300,000 → V=318,000                     |                     Growth 6.0% |
| Vprev=300,000, V=318,000, C=15,000            |           Adjusted growth ≈1.0% |
| อาหาร budget=8,000, actual=8,450              | เกิน 450 บาท หรือ 5.625% → 5.6% |

เพิ่ม fixture ที่ saving actual ต่างจาก budget เพื่อพิสูจน์ว่า expense remaining กับ total remaining ไม่ถูกใช้สลับกัน รวมถึง zero denominators, missing prior month/snapshot, วันที่ข้ามปี/ก.พ., archived categories, month gaps และ deleted recurring records

## 13. Definition of Done และ stop conditions

Task เป็น DONE เมื่อ deliverable เชื่อมกับระบบจริงตามขอบเขต, acceptance ผ่าน, tests ที่เกี่ยวข้องผ่าน และมี handoff พร้อมหลักฐานจริง งานเอกสารหรือ preparation ให้ตรวจเนื้อหา/ความครบถ้วนตามขอบเขตโดยไม่อ้างว่าทดสอบ runtime แล้ว

- MVP จบที่ T22: ผ่าน Access, ตั้งค่า/หมวด/งบ/รายได้/รายการ/สรุปเดือน ใช้ได้ทั้งมือถือและคอม และเปิดเดือนซ้ำไม่ทำข้อมูลซ้ำ
- Phase 2 จบที่ T29: recurring ไม่ฟื้นหลังลบ, snapshot แยกจากเงินใส่เพิ่ม, CSV/JSON ครบ และ migration ไม่ทำข้อมูลเดิมเสีย
- Core product พร้อม release หลัง T33 และพร้อมใช้งานจริงเมื่อ T34 มีหลักฐาน environment/deployment ครบ: metrics/แนวโน้มถูกต้อง, UI states/accessibility ผ่านเกณฑ์ และ runtime/auth/Cron ผ่าน
- T35 ไม่บล็อก core product หากไม่ได้เลือก R2; decisions ที่ยัง OPEN ต้องไม่มีผลต่อพฤติกรรมที่ประกาศว่าเสร็จแล้ว
- หยุดเมื่อครบ phase ที่มอบหมาย ไม่เพิ่ม feature นอก scope หรือสร้าง abstraction/dependency ที่ไม่มี task รองรับ

สถานะ ณ การจัดทำแผน: สร้างเฉพาะ `task.md`; ยังไม่มี implementation, dependency installation, database, deployment หรือผลทดสอบแอป

## 14. Implementation update — 1 ธันวาคม 2026

Phase 0 T01–T06 เสร็จตามขอบเขต local foundation: scaffold/build/Workers preview, shared contracts/test harness, money/calendar, D1 migrations และ Access guard ผ่านการตรวจจริง ดู [รายงานส่งต่อ](docs/phase-0-verification.md). ไม่มี production provisioning/deployment หรือ feature UI/CRUD. งานพร้อมต่อ T07, T08 และ T11; ยังไม่เริ่ม Phase 1. รายการเตือน dependency และ experimental proxy บันทึกในรายงานแล้ว
