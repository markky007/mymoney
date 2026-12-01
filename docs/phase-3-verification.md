# Phase 3 verification — T30–T33

วันที่ 1 ธันวาคม 2026 (Asia/Bangkok). Phase 3 DONE ในขอบเขต automated Chromium + local compiled Worker และ authenticated production smoke. D08 ผู้ใช้ยืนยัน C/(salary+extra); D10 ใช้ native SVG. ไม่เปลี่ยน schema หรือเพิ่ม package.

## T30 — ChartWithTable

`src/components/trends/chart-with-table.tsx` bar/line reusable มี legend, Thai live status จาก focus/click, SVG accessible name/description และ semantic table ทุกค่า. เส้น adjusted เป็น dashed + marker ใหญ่; ไม่ต่อข้าม null. Bar ฐาน 0 รองรับ signed remaining. ไม่มี dual axis/donut. มือถือเลื่อนเฉพาะ chart/table region เพื่ออ่าน labels; page ไม่มี overflow. SSR/Workers build ผ่านโดยไม่ใช้ browser globals ขณะ render.

เปรียบเทียบตัวเลือกและ official references ใน docs/decisions.md. ไม่มี chart package/download เพิ่ม. Client static chunks รวม 1,088 KiB บนดิสก์ใน build นี้ (ไม่ใช่ transfer size หรือ chart-only delta); Worker dry-run 6,048.45 KiB / gzip 1,237.48 KiB. ไม่อ้าง performance benchmark จากตัวเลข bundle.

## T31 — Historical metrics

`src/lib/server/history.ts` + `src/lib/domain/history.ts` และ guarded `GET /api/trends`. D1 batch อ่านช่วงพร้อมเดือน baseline โดยไม่ initialize หรือ recurring generation. รองรับ rolling 12 เดือน, ม.ค.–ธ.ค., selected category budget/actual/remaining และ %; S/C/I/V คงความหมาย. initialized zero ต่างจาก missing; snapshot-only ไม่แต่ง C/I; missing snapshot ไม่ข้ามเดือน. ฐาน 0/ขาดเป็น N/A. รวมช่วง ΣC/ΣI. ตรวจ safe integer aggregates.

Fixture หลัก Worker: Sprev=2000, S=3000 → MoM 50%; salary=10000, extra=5000, C=2000 → savings 13.333…%; Vprev=50000, V=55000 → growth 10%, adjusted 6%. หมวดงบ=3500/actual=3000. มี missing snapshot, explicit 0, empty year, calendar lower bound, invalid year/category และ unauthenticated query. ข้อมูลสมมติอยู่ใน isolated D1 เท่านั้น.

## T32 — Trends page

`TrendsView` 2 มุมมอง ใช้จ่าย / เงินเก็บและพอร์ต; range/year/category อยู่ใน URL; แสดงชื่อช่วงจริง. กราฟ S, MoM, category budget/actual/remaining บาทและ %, C/I, savings rate, V, growth ทั้งสองสูตร พร้อมตาราง. Disclosure ระบุฐานรายได้, สูตร, N/A, ข้อจำกัดเงินถอนและเวลาเติมเงิน. ข้อความช่วงยังไม่สิ้นสุด/อนาคตและยอด recurring ล่วงหน้า. SnapshotForm เชื่อม refresh history หลัง save; failure คง draft. Request abort/version + response URL ป้องกันข้อมูลเก่าใต้ช่วงใหม่; error/retry ไม่แสดงยอดเก่าใต้ error.

## T33 — Regression และ UX/accessibility

| คำสั่ง                   | ผลจริง                                                                 |
| ------------------------ | ---------------------------------------------------------------------- |
| npm run typecheck        | PASS (และ TypeScript ใน final build ผ่าน)                              |
| npm run lint             | PASS                                                                   |
| npm test                 | PASS 42 tests / 7 files                                                |
| npm run test:integration | PASS 33 D1 checks                                                      |
| npm run build:worker     | PASS Next 16.4.6 + OpenNext 1.20.19                                    |
| npm run test:worker      | PASS 215 checks = foundation 51 + Phase 1 91 + Phase 2 53 + Phase 3 20 |
| npm run test:browser     | PASS 5 tests ทั้งแอปบน final deploy build                              |
| git diff --check         | PASS                                                                   |

Browser regression ครอบ month/transactions/settings/trends, setup, budget, create/edit/delete/replay, recurring, export, snapshots, zero salary, Thai long labels/notes, IME composition events, จำนวนเงินเพดาน/สตางค์, 27+ categories, keyboard dialog/focus, 200% CSS zoom, short viewport, failure/session guard. Trends เพิ่ม empty year/no initialization, snapshot refresh, focus/click status, network error hides tables/retry และ 390/1440px ไม่มี page overflow. ตารางทุกกราฟและ reduced motion ใช้ semantics/CSS เดิม. Tokens/contrast ไม่เปลี่ยน ดู DESIGN.md และ Phase 1 verification.

ตรวจภาพ desktop/mobile หนึ่งรอบ พบ SVG labels เล็กบนมือถือ จึงคง min-width ใน scroll region แล้วตรวจยืนยัน final batch อีกหนึ่งรอบ. ภาพข้อมูลสมมติ: [portfolio desktop](evidence/phase-3/portfolio-1440.png), [portfolio mobile](evidence/phase-3/portfolio-390.png), [expense mobile](evidence/phase-3/expense-390.png). รันทดสอบ regression เดิมครบ โดยคงไฟล์ภาพ Phase 1 เดิมไว้; ภาพใหม่ของ Phase 3 อยู่ใน directory แยก.

## Debug ledger

- Sandbox ไม่อนุญาต localhost port/log path และ remote DNS: รัน tests/Cloudflare commands แบบ escalated ที่ได้รับอนุญาตแล้ว ไม่เปลี่ยน app guard.
- Browser test แรกกรอก snapshot ก่อน tab navigation commit ทำให้ dirty guard ยกเลิก URL ใหม่. Trace ยืนยันกลับจาก portfolio URL ไป expense URL; snapshot PUT สำเร็จ. เพิ่ม assertion รอ aria-pressed ก่อนกรอก (ไม่แก้ product guard) จากนั้นทั้ง suite ผ่านสองรอบ รวม final build.
- Production reload ช่วง release ครั้งแรกแสดง connection error; Retry สำเร็จโดยไม่เปลี่ยน code. เปลี่ยน portfolio และ reload อีกครั้ง charts โหลดสำเร็จ ไม่มี error; authenticated health ready. ไม่อ้าง root cause ของ transient ครั้งนี้ว่าแน่ชัด.

## Release และขอบเขตหลักฐาน

สำรอง D1, migrate no-op และ deploy สำเร็จ ดู docs/deployment.md สำหรับ version/rollback/row preservation. Production smoke เป็น read-only ไม่เติม fixture/ไม่บันทึก snapshot จริง. ไม่มี physical iOS/Android, OS Thai IME, screen-reader หรือ browser-matrix certification; touch path ทดสอบ click/focus และ responsive Chromium. OpenNext ยังเตือน experimental Node middleware ตามเดิม โดย outer Worker JWT guard ป้องกันก่อน routing. D09 automatic R2 backup ยัง OPEN และ T35 ไม่อยู่ใน Phase 3. ไม่อ้าง T34 full release acceptance หรือ remote Cron event ว่าตรวจครบ.

## Handoff

งานหลักที่เพิ่ม: domain/history, server/history, /api/trends, components/trends, snapshot refresh callback, globals chart styles, formula/Worker/browser tests, contracts/decisions/DESIGN/task/release evidence. ไม่แก้ข้อมูลเดิมหรือ schema. งานพร้อมต่อ: T34 release acceptance ที่เหลือ และ T35 เฉพาะเมื่อยืนยัน D09.
