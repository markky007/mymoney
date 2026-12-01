# Phase 1 — MVP verification และ handoff

วันที่: 1 ธันวาคม 2026 (Asia/Bangkok)  
สถานะ: T07–T22 DONE สำหรับ local Workers runtime; ยังไม่ได้ deploy หรือเชื่อม Cloudflare account จริง

## ผลที่ส่งมอบ

หน้าเดือน รายการ และตั้งค่าใช้ข้อมูล D1 จริงผ่าน protected Route Handlers. เริ่มต้น DB ว่างได้โดยเลือกหมวดตัวอย่างเอง ไม่มี transactions หรือ snapshots สมมติใน app startup. เงินเดือน 0 และข้ามการตั้งงบใช้งานได้. `/trends` เป็นทางนำทางพร้อมข้อความรอ Phase 3 ไม่แสดง metrics ที่ยังไม่พัฒนา

| Task | พฤติกรรมและไฟล์หลัก                                                                                                                                                                                 |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T07  | `src/lib/server/settings.ts`, `src/app/api/settings/route.ts`: อ่าน/แก้ default salary 0–9,999,999,999 สตางค์; THB/Bangkok คงที่; ไม่เขียนเงินเดือนหรืองบเดือนเดิม                                  |
| T08  | `src/lib/server/categories.ts`, `src/app/api/categories/`: เพิ่ม/แก้ชื่อ/เรียง/เก็บถาวร/ลบหมวดไม่มี reference; ล็อกชนิดตามประวัติ; archive ปิด templates ใน batch เดียว                             |
| T09  | `src/lib/server/months.ts`, prepare route: marker, salary และงบ active จากเดือนก่อนปฏิทินใน atomic D1 batch; concurrent loser อ่าน winner และบันทึก receipt ของตัวเอง; ไม่คัดทับเดือนที่สร้างแล้ว   |
| T10  | `src/lib/server/transactions.ts`, `summary.ts`, API months/transactions: งบ batch, salary เดือน, CRUD extra/expense/saving, derive month จากวัน, stable order, filtered totals และ persisted replay |
| T11  | `src/app/globals.css`, layout และ fonts: tokens ตาม D01, Noto Sans Thai self-host 400–600 พร้อม OFL, tabular numerals และ reduced motion                                                            |
| T12  | `src/components/ui/controls.tsx`: forms, field errors/focus, notice/status, empty/loading/error, native dialog focus trap/return และ confirm delete                                                 |
| T13  | controls และ `transactions/entry-panel.tsx`: MoneyInput ไม่ปัด/ไม่ย้าย caret, DateField, CategorySelect ตามชนิดและ archive, desktop panel/mobile full page, draft และ cross-month notice            |
| T14  | `src/lib/domain/totals.ts`, `server/summary.ts`: I/S/C แยก, salary/extra, unallocated ไม่รวม extra, actual/budget/remaining และ percentage=null เมื่อ budget=0; initialized=false ต่างจาก salary=0  |
| T15  | `src/components/finance-app.tsx`, app routes: sidebar/bottom navigation, URL month/filters, Back/Forward, explicit preparation, abort/request identity ไม่ใช้ response ของ context เก่า             |
| T16  | `src/components/settings-view.tsx`: default salary, currency/timezone อ่านอย่างเดียว, หมวด CRUD/เรียงด้วยปุ่ม/เก็บถาวร, kind lock และเก็บ draft เมื่อ error                                         |
| T17  | `src/components/first-use.tsx`, `/api/setup`: salary + หมวดที่ผู้ใช้เลือก + เดือนแรกใน batch เดียว; replay/reload ไม่ทำ setup ซ้ำ; ข้ามงบและไม่เลือกตัวอย่างได้                                     |
| T18  | `src/components/budget/month-view.tsx`: I/S/C summary, desktop inline editor/mobile whole-month panel, draft totals และยอมบันทึกเกิน salary; saving เกินแผนไม่เป็นสีแดง                             |
| T19  | entry panel, salary dialog และ client API: เพิ่ม/แก้จากต้นทาง, cross-month confirmation, mutation key คงเดิมเมื่อ retry และ refetch หลัง success; salary แก้ผ่านส่วนรายได้เท่านั้น                  |
| T20  | transaction list + FinanceApp filters: desktop rows/mobile list, URL filters และ I/S/C ของผลกรอง, edit/delete confirm, history หมวด archive และแยก no-data/no-filter-results                        |
| T21  | `scripts/test-phase1.mjs`, `scripts/test-worker.mjs`, domain totals tests: ตรวจผ่าน compiled Worker + workerd/D1 ไม่อาศัย mock DB                                                                   |
| T22  | `tests/browser/mvp.spec.ts`, `scripts/serve-e2e.mjs`, ภาพใน `docs/evidence/phase-1/`: Chromium เรียก SSR, JS/CSS/font และ API ของ compiled Worker จริง                                              |

## คำสั่งตรวจและผลจริง

ใช้ Node 24.22.1; browser Chromium 159.0.8154.6 ที่ตรง Playwright 1.65.1. รันจาก project root; ตั้ง WRANGLER_LOG_PATH=.wrangler/logs เพื่อเก็บ logs ใน workspace. workerd/Chromium ต้องเปิด localhost จึงรันนอก sandbox ที่ปฏิเสธ listen; ไม่มีการ deploy ทรัพยากรจริง

| คำสั่ง                     | ผล                                                                                                                          |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`        | PASS                                                                                                                        |
| `npm run lint`             | PASS; 0 errors/0 warnings                                                                                                   |
| `npm test`                 | PASS 5 files / 35 tests รวม exact satang, Bangkok/calendar, contract validation, Access และ aggregate totals                |
| `npm run db:generate`      | PASS — No schema changes; custom triggers มี migration/journal/snapshot แยก                                                 |
| `npm run db:migrate:local` | PASS — 0002_archive-guards.sql ต่อจาก Phase 0 ใน local D1, 6 commands สำเร็จ                                                |
| `npm run test:integration` | PASS — 31 D1 checks รวม migrate DB ว่าง, constraints, concurrent replay, rollback และ persisted replay หลัง runtime restart |
| `npm run build:worker`     | PASS — Next production build และ OpenNext bundle, ทุก business route อยู่ใน output                                          |
| `npm run test:worker`      | PASS — 51 foundation/settings checks + 91 Phase 1 Worker/D1 checks                                                          |
| `npm run test:browser`     | PASS — 3 tests รวม anonymous guard, MVP end-to-end และ stress/accessibility states                                          |

รันทดสอบ browser หลัง `build:worker` และ `test:worker` เสมอ เพราะใช้ `.wrangler/bundle/index.js` และ `.open-next/assets`. `serve-e2e.mjs` เป็น test-only localhost proxy ที่ sign JWT สมมติและเสิร์ฟ asset จริง; production guard ไม่มี bypass/test secret. JWKS outbound ถูกแทนเฉพาะ test runtime. D1 fixtures อยู่ใน isolated in-memory test DB ไม่ใช่ `.wrangler/state` ของ dev หรือ production

## Acceptance ที่ตรวจ

- initialize เดือนเดียวกัน 4 คำขอพร้อมกันได้ salary หนึ่ง record; salary ที่แก้เป็น 0 และงบที่แก้ไม่ถูกเติมกลับ; เดือนเว้นช่วงไม่คัดข้ามไปเดือนล่าสุด; 1000-01 ไม่มีเดือนก่อนใน supported range จึงเริ่มงบ 0
- บังคับ failure กลาง initialization และ budget batch แล้วไม่เหลือข้อมูลครึ่งชุด/receipt; retry key เดิมสำเร็จหลังเอา fault ออก
- response หายหลัง transaction บันทึกจริงแล้ว: draft อยู่และ retry ได้รายการเดียว; key เดิม payload ต่างคืน 409; replay settings/reorder เก่าหลังข้อมูลเปลี่ยนคืนผลเดิมโดยไม่เขียนค่ากลับ
- ค่า 0/ติดลบ/เกินเพดาน/ทศนิยมเกินสองหลัก/วันที่ไม่จริง/โน้ตเกิน 500/ความสัมพันธ์ income-category ผิด ถูกปฏิเสธ; Unicode emoji นับ code points และรับโน้ต 500 code points
- salary ไม่สร้างผ่าน extra form ไม่ลบผ่าน transaction API; S ไม่รวม saving, C ไม่เป็นรายจ่ายเกินงบ; unallocated อ้าง salary เท่านั้น; aggregate เกินเพดาน input ได้ถ้ายัง safe integer
- archive ปิด template, ไม่เติมงบเข้าเดือนใหม่, ไม่รับรายการใหม่/การย้ายเข้าหมวดนั้น; ยังแก้รายการและงบเดิม/ค้นประวัติ/เปลี่ยนชื่อได้; DB triggers ป้องกัน race ไม่พึ่ง pre-read อย่างเดียว
- ย้ายรายการข้ามเดือนปรับ source/destination totals; delete replay ไม่ฟื้นรายการ; filter totals สอดคล้องกับข้อมูลที่กรอง
- first use → งบเกินเงินเดือน → expense/saving/extra → filter → cross-month edit → delete → archive → historical query → month Back/Forward ผ่าน browser
- session 401 และ network/lost-response ไม่ทิ้ง draft; error มี inline recovery; เปลี่ยนเดือนแล้วโหลดล้มเหลวไม่วางยอดเดือนเก่าไว้ใต้เดือนใหม่
- native dialog Tab/Shift+Tab trap, Escape dirty confirmation และ focus return; label/control ใช้งานผ่าน accessible role; invalid money/note focus ไปช่องนั้น
- widths 320, 360, 390, 768, 1024, 1440px ไม่ scroll แนวนอนทั้งหน้า; settings 27 หมวดและชื่อไทย 100 code points ไม่ล้น; CSS zoom 200% ที่ viewport 640px พร้อม reflow 320 CSS px; ลด viewport เหลือ 390×480 แล้วปุ่มบันทึกยังเลื่อนเข้าถึงได้
- ทดลอง composition events + ไทยในโน้ต; ไม่มี pageerror/hydration error ใน MVP browser flow

Contrast คำนวณจาก CSS ที่ใช้จริง: text 14.10:1, muted 6.20:1, primary 6.39:1, positive 7.20:1, warning 6.72:1, negative 6.30:1 บน white; control border 3.50:1 บน white / 3.29:1 บน canvas. Focus primary ผ่าน 3:1. ไม่ใช้สีเพียงอย่างเดียวกับสถานะงบ

## ภาพหลักฐาน (ข้อมูลสมมติ)

- [Desktop เดือน](evidence/phase-1/month-1440.png)
- [Mobile เดือน](evidence/phase-1/month-390.png)
- [Mobile entry panel](evidence/phase-1/entry-390.png)
- [200% zoom / long-content reflow](evidence/phase-1/month-200-percent.png)
- [Settings หมวดจำนวนมาก](evidence/phase-1/settings-1440.png)

ตรวจ render เป็น desktop/mobile batch เดียว และยืนยันอีกหนึ่งรอบหลังปรับพื้นที่ปุ่มบันทึก. full-page screenshot จับ bottom nav ตาม viewport จึงเห็นแถบนำทางกลางภาพยาว; ในการใช้งานจริง nav อยู่ขอบล่าง viewport และมี padding ให้เลื่อนถึงรายการสุดท้าย

## ขอบเขตหลักฐานและงานต่อ

- Local compiled Worker ผ่าน workerd/Miniflare พร้อม asset binding จริงจาก build; ยังไม่ได้ทดสอบ Cloudflare staging/Access policy/domain ของเจ้าของจริง ซึ่งเป็น T34
- 200% เป็น Chromium CSS zoom + 320px reflow; short viewport/composition events เป็นการจำลอง ไม่ใช่หลักฐาน virtual keyboard/Thai IME บน iOS/Android จริง. ให้ตรวจอุปกรณ์จริงและ assistive technology ใน T33/release; ไม่อ้าง WCAG certification หรือรองรับ browser ทุกตัวจากชุดนี้
- OpenNext ยังเตือน Node middleware experimental; outer Worker JWT guard เดิมคงทำงานก่อน image/static routes. ข้อจำกัด dependency/audit ของ Phase 0 ยังไม่ได้แก้ในงานนี้
- Recurring generation/ledger, export, snapshot และ charts ยังไม่ได้ทำ. `/trends` เป็น placeholder ที่บอก Phase 3 ชัดเจน. D06–D09/D10 charts ยัง OPEN
- พร้อมเริ่ม T23/T24 export; T25 recurring ต้องสรุป D06/D07 ก่อน; ไม่ได้เพิ่ม Cron, R2, import, Undo หรือการถอนเงิน

## Debug ledger

| การตรวจ               | สิ่งที่พบ / ข้อสรุป                                                                                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browser launch รอบแรก | เครื่องมี Chromium 1254 แต่ Playwright ต้องการ 1255; ดาวน์โหลด browser ที่ตรง dependency ไม่เปลี่ยน application code                                                  |
| MVP รอเลือกหมวด       | trace/accessibility snapshot มี combobox และ options จริง; `getByLabel(exact)` ไม่ตรง text ของ label ที่ครอบ select. ใช้ accessible role + name; ทั้ง flow เดินต่อได้ |
| Error-state assertion | Next มี route announcer role=alert อีกตัว; จำกัด assertion ที่ main. การโหลดผิดพลาดและการซ่อน metrics ทำงานอยู่แล้ว                                                   |
| ตรวจ viewport แบบสั้น | เพิ่ม sticky actions และผูก max-height กับ visualViewport เพื่อให้ panel เลื่อนถึงปุ่มได้; browser test ตรวจ bounding box ในพื้นที่ 480px ผ่าน                        |
| Final gate            | 35 unit/domain/Access tests, 31 D1 checks, 142 Worker checks และ 3 browser tests ผ่าน                                                                                 |
