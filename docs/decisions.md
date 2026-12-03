# Decisions — Phase 0

อัปเดต 1 ธันวาคม 2026 (Asia/Bangkok). Requirement อ้าง Spec; ข้อเสนอ UX จะมีผลเมื่อยืนยันในตารางนี้เท่านั้น ผู้ใช้ตอบยืนยัน D01 และชุดกฎ D02–D05 ในแชตที่สั่งเริ่ม Phase 0 เมื่อ 30 พฤศจิกายน 2026 ก่อนข้ามวัน

| ID / สถานะ                           | ข้อสรุป / เหตุผล                                                                                                                                                                                                                                              | ผู้ตัดสินใจ / แหล่งอ้างอิง / งานที่เกี่ยวข้อง                        |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| D01 ACCEPTED                         | A สมุดงบรายเดือน, ภาษาไทย, light theme; ใช้ tokens ใน UX §7 เป็นฐานตอน T11; ปี ค.ศ.                                                                                                                                                                           | ผู้ใช้; UX §2, §3, §7; T11–T13, T15–T20                              |
| D02 ACCEPTED                         | ล็อก expense/saving เมื่อมี budget, transaction หรือ recurring template อ้างอิง เพื่อคงความหมายประวัติ; แก้ชื่อยังสะท้อนข้อมูลเก่าตาม category ID                                                                                                             | ผู้ใช้; Spec FR-1, UX §10; T05, T08, T16                             |
| D03 ACCEPTED                         | Archive เก็บประวัติและงบเดิม, ไม่เติมหมวดเข้าเดือนใหม่; แก้รายการเดิมของหมวด archived ได้ แต่เพิ่มหรือย้ายรายการอื่นเข้าหมวดนั้นไม่ได้ (รวมย้อนหลัง); ปิด templates ที่อ้างถึงหมวดนั้น; รายการที่สร้างไปแล้วคงอยู่                                            | ผู้ใช้; Spec FR-1, UX §10; T05, T08–T10, T16, T25–T27                |
| D04 ACCEPTED                         | default salary เปลี่ยนเฉพาะเดือนที่ยังไม่ initialize; คัดงบจากเดือนก่อนปฏิทินโดยตรง ถ้าเดือนไม่มีเริ่มงบ 0 ไม่ข้ามไปเดือนล่าสุด; ไม่แก้งบหรือเงินเดือนของเดือนที่ initialize แล้ว                                                                             | ผู้ใช้; Spec FR-2–FR-4, UX §6, §10; T07, T09, T15, T17               |
| D05 ACCEPTED                         | เงิน input 0–99,999,999.99 บาท; expense/saving/extra/template >0; salary/budget/snapshot เป็น 0 ได้; ห้ามติดลบ; note ≤500 Unicode code points (ไม่นับ grapheme); วันที่ default ของเดือนปัจจุบันคือวันนี้ Bangkok เดือนอื่นวันที่ 1; balance ที่คำนวณติดลบได้ | ผู้ใช้; Spec §4, §7–§8, UX §5.3, §7.2; T04–T10, T13, T19, T28        |
| D06 ACCEPTED                         | สร้างรายการประจำล่วงหน้าทั้งเดือน รวมในยอดจริง พร้อมป้ายอนาคตและยอดรวมอนาคต                                                                                                                                                                                   | ผู้ใช้ยืนยันในแชต Phase 2 วันที่ 1 ธันวาคม 2026; T25–T27, T31        |
| D07 ACCEPTED                         | เพิ่ม/แก้/เปิดหรือปิด template มีผลตั้งแต่เดือนถัดไป Bangkok; actual เดิมคงอยู่; ledger จำ template/month ที่สร้างแล้วแม้ลบ actual เพื่อไม่สร้างกลับ                                                                                                          | ผู้ใช้ยืนยันในแชต Phase 2 วันที่ 1 ธันวาคม 2026; T25–T27             |
| D08 ACCEPTED                         | อัตราเงินเก็บ C/(salary+extra); รวมช่วงใช้ ΣC/ΣI                                                                                                                                                                                                              | ผู้ใช้ยืนยันในแชต Phase 3 วันที่ 1 ธันวาคม 2026; Spec §6/§9; T31–T32 |
| D09 OPEN                             | ไม่ provision R2; manual export อยู่ใน scope; automatic backup รอเลือก                                                                                                                                                                                        | ผู้ใช้; Spec §9; T35 เท่านั้น                                        |
| D10 state ACCEPTED / charts ACCEPTED | React local state + URL สำหรับเดือน/filters; server เป็น source of truth; ไม่เพิ่ม global store ตอน scaffold; charts ใช้ native SVG + ChartWithTable ตาม T30                                                                                                  | Integrator (การเลือก implementation ตาม T02); Spec §3; T02, T30      |

## Foundation implementation decisions

- npm + exact direct versions + package-lock.json; Node 22–24. Next 16.4.6, React 19.3.1, OpenNext 1.20.19, Wrangler 4.169.1 รองรับกันตาม adapter peer range ที่ตรวจจาก npm. TypeScript 6.0.3 ใช้แทน 7 เพราะ typescript-eslint ปฏิเสธ TS7; ESLint 9.39.5 เพื่อให้ตรง peer ของ Next plugins (ข้อจำกัด support ดู verification)
- Route Handlers เป็น data/mutation/export boundary, ไม่ใช้ Server Actions. ทุก operation ผ่าน session cookie guard; mutation ต้องตรวจ Origin/JSON และ validate ซ้ำฝั่ง server
- เพิ่ม `months` และ `mutation_receipts` นอกเหนือ 6 ตาราง Spec เพื่อแยก initialized-zero และ persisted retry. Snapshot ไม่ FK กับ months เพราะกรอก snapshot ไม่จำเป็นต้องสร้างงบ/เงินเดือน
- `workers/index.ts` ครอบ OpenNext fetch ด้วย session cookie guard ก่อน image/static routing; `src/proxy.ts` ป้องกัน dev และ Next requests เพิ่มเติม. ไม่พึ่ง experimental Node proxy เป็นด่านเดียวใน production
- D11 ACCEPTED: เลิก Cloudflare Access ใช้รหัสผ่านคนเดียว + session cookie อายุ 180 วัน ในแอป (ผู้ใช้ยืนยัน 3 ธันวาคม 2026)
- Category kind trigger อยู่ใน custom migration และ FK เป็น RESTRICT; archive validation/service และ month initialization จะทำใน T08/T09 ไม่อ้างว่าเสร็จใน T05
- ไม่มี Cron HTTP route, real account provisioning, deployment, business CRUD หรือ feature UI ใน Phase 0

แหล่งเทคนิค: [OpenNext setup](https://opennext.js.org/cloudflare/get-started), [supported versions](https://opennext.js.org/cloudflare), [custom Worker](https://opennext.js.org/cloudflare/howtos/custom-worker), [Access JWT validation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/).

## Phase 1 implementation decisions (1 ธันวาคม 2026)

- ไม่เปลี่ยน D01–D05. เพิ่ม `0002_archive-guards.sql` เป็น triggers เพื่อป้องกัน race ที่หมวดถูก archive ระหว่าง pre-read กับ write: transaction ใหม่/การย้ายหมวด, budget ใหม่ และ active template ใน archived category ถูกปฏิเสธ. Budget เดิมและ transaction ที่คง category เดิมยังแก้ได้ตาม D03. Archive + ปิด templates อยู่ใน receipt batch เดียว
- Migration เป็น additive; ไม่เปลี่ยนตาราง/ข้อมูล Phase 0. เก็บ Drizzle journal/snapshot ของ custom migration เพื่อไม่ให้ generate เลขชน. ถ้าต้อง rollback โค้ด Phase 1 ให้ rollback application ก่อน; triggers ไม่ทำลายข้อมูลเก่า และถ้าต้องยกเลิกให้ DROP TRIGGER ทั้งห้าตามชื่อใน 0002 หลังมี backup โดยไม่ลบตาราง/receipts
- `/api/setup` เป็น first-use operation ตาม T17 รวม default salary, หมวดที่เลือกเอง, marker, salary และงบ 0 ใน D1 batch เดียวพร้อม receipt; เมื่อมีเดือนแล้วใช้ services ปกติ. ไม่สร้าง recurring/snapshot/รายการสมมติ. GET ตรวจ eligibility อย่างเดียว ไม่ initialize
- Prepare ใช้ unique month marker; concurrent loser อ่าน month ที่ชนะแล้วสร้างเฉพาะ receipt ของตน. ขอบ supported calendar 1000-01 ไม่มี source month จึงเริ่มงบ 0 โดยไม่เรียก previousMonth นอกช่วง
- Boundary/read models อยู่ `src/lib/domain/models.ts`; สูตรรวม integer satang อยู่ `domain/totals.ts`; UI import จาก domain เท่านั้น. Dynamic queries ใช้ D1 prepared SQL เพื่อทำ batch/conditional read/write ชัดเจน; Drizzle schema/connection และ migrations เดิมคงเป็นฐาน
- Desktop budget editor แทรกใน section เดิม; mobile ใช้ whole-month panel. Native dialog ใช้ focus trap/return ของ browser. MoneyInput ไม่จัด comma ระหว่างพิมพ์เพื่อคง caret และ composition; display read-only ใช้ formatMoney
- Playwright เรียก compiled OpenNext Worker ผ่าน local workerd พร้อม assets จริงและ session cookie สมมติที่ sign ใน test proxy เท่านั้น; ไม่มี env test bypass ใน application. ข้อจำกัด 200% CSS zoom/short viewport และ physical device ระบุใน verification

## MVP deployment authorization (1 ธันวาคม 2026)

- ผู้ใช้สั่ง run migration/deploy และเลือก workers.dev พร้อม Cloudflare Access. เปลี่ยนแผนจาก custom-domain-only เป็น workers.dev ที่ต้องมี Access ก่อนเปิดใช้งาน; ยังไม่เปิด hostname จนผ่าน gate. ไม่ใช่การตัด Access ออก
- Provision D1 ชื่อ mymoney แยกจาก app-db เดิม, ผูก ID จริงใน wrangler config, migrate ทั้งสามไฟล์ และ deploy code/assets แล้ว. T34 ยัง IN_PROGRESS เพราะ Zero Trust activation ต้องให้เจ้าของดำเนินการ billing/Terms และ authenticated production verification ยังไม่ผ่าน ดู docs/deployment.md

## Phase 2 implementation decisions (1 ธันวาคม 2026)

- เวอร์ชัน template เก็บตาม effective month; แก้หลายครั้งก่อนมีผลใช้ค่าล่าสุดของเดือนนั้น เดือนที่ยังไม่เปิดใช้เวอร์ชันล่าสุดที่มีผลแล้ว ไม่แก้ actual ที่สร้างไว้ แม้เดือนอนาคตถูกเปิดก่อนแก้ template
- D03 archive ปิดทั้ง template และเวอร์ชันที่เกี่ยวข้องทันที (เป็นข้อยกเว้นของ toggle เดือนถัดไป) และ actual เดิมคงอยู่ หมวดที่ถูกอ้างในเวอร์ชันเก่าถือว่ามีประวัติ
- Ledger + actual สร้างใน D1 batch เดียว แต่ละ template/month มี unique ledger และ token เฉพาะ attempt ป้องกัน Cron/lazy ซ้ำ รวม retry หลัง failure; actual ถูกย้ายข้ามเดือนหรือเปลี่ยนเป็น income จะตัด recurring linkage โดย ledger เดือนเดิมยังอยู่ เพื่อคงการแก้ transaction ข้ามเดือนของ Phase 1
- Cron `0 17 L * *` = 00:00 Bangkok วันที่ 1; ใช้ scheduledTime แทนเวลาที่ handler ทำงานจริง ใช้ shared prepare/generation service และไม่มี HTTP Cron route
- Export อ่าน 10 ตารางใน D1 batch เดียว: ตารางธุรกิจ 6 ตาราง รวม months, mutation_receipts, recurring_versions และ recurring_occurrences; schema_version=1, exported_at UTC ISO, timezone Asia/Bangkok, money_unit satang ไม่ export environment/JWT/secrets CSV ข้อความที่ขึ้นต้นสูตรรวม whitespace จะ prefix apostrophe
- Migration 0003 เพิ่มตารางและ triggers, backfill versions/ledger จาก recurring เดิม โดยไม่แก้ 8 ตารางเดิม Rollback application กลับ Phase 1 ได้โดยเก็บตารางใหม่ไว้ ห้ามลบ ledger เมื่อกลับมา Phase 2 เพราะจะสูญเสีย tombstone; ไม่ทำ destructive down migration
- แหล่ง runtime: [D1 batch transaction](https://developers.cloudflare.com/d1/worker-api/d1-database/), [Cron UTC และ L](https://developers.cloudflare.com/workers/configuration/cron-triggers/)

## Phase 3 implementation decisions (1 ธันวาคม 2026)

- D10 charts: เปรียบเทียบ Recharts (responsive/accessibility layer แต่เพิ่ม dependency/runtime) กับ native SVG (กราฟ bar/line คงที่เพียง 12 จุด). เลือก native SVG + reusable ChartWithTable ไม่เพิ่ม dependency; SSR ไม่ใช้ window/ResizeObserver, responsive ผ่าน viewBox. จุดข้อมูลมี keyboard focus/click และข้อความไทย live status; ตารางทุกค่าแสดงเสมอสำหรับ touch/assistive technology. เส้นประแยก adjusted growth, snapshot หายเป็น gap, bar ฐาน 0 (signed remaining รองรับค่าติดลบ). ไม่มี dual axis/donut.
- แหล่งอ้างอิงที่ตรวจ: [Recharts sizes](https://recharts.github.io/en-US/guide/sizes/), [Recharts accessibility](https://github.com/recharts/recharts/wiki/Recharts-and-accessibility), [MDN SVG accessible names](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/title).
- GET /api/trends อ่าน D1 ด้วย batch เดียว (markers, monthly aggregates, snapshots, budgets, category actuals), รวมเดือนก่อนช่วงเป็น baseline. ไม่เรียก prepare/generate/initialize. ไม่มีข้อมูลเป็น null; initialized zero เป็น 0; snapshot อย่างเดียวไม่สร้างรายได้/เงินเก็บ 0. category selector จำกัดผลเฉพาะงบ/actual ส่วน S/C/I/V คงฐานรวมชัดเจน.
- ไม่เปลี่ยน schema หรือ data shape เดิม จึงไม่มี migration ใหม่ใน Phase 3. Remote migration apply ยังตรวจ idempotency และ pending ตามคำขอ release. Rollback code ไป Phase 2 ได้ทันที ไม่ต้อง rollback schema.
