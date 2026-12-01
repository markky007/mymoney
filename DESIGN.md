# MyMoney — Design system ที่ใช้จริงใน Phase 1

วันที่ตรวจ render: 1 ธันวาคม 2026 (Asia/Bangkok). แหล่งจริง: `src/app/globals.css`, `src/app/layout.tsx`, `src/components/`; ภาพและผลตรวจใน `docs/verification.md`

ทิศทาง D01: A · ภาษาไทย · light theme. Surface mode: Operate. หน้าเดือนให้เห็นใช้จ่าย/งบเหลือ/เก็บลงทุนก่อนส่วนรายหมวด; หลีกเลี่ยงการใช้ยอดเก็บเป็นรายจ่าย. ไม่มีธีมใหม่หรือ chart library ใน Phase 1

## Tokens

| บทบาท                            | ค่าที่ใช้                   |
| -------------------------------- | --------------------------- |
| canvas / surface / muted surface | #F6F8FB / #FFFFFF / #EEF2F7 |
| text / muted text                | #172B4D / #52627A           |
| border / control border          | #D8E0EA / #7C8AA0           |
| primary / hover / soft           | #2458C6 / #1B45A0 / #EAF0FC |
| positive / soft                  | #176349 / #EAF5EF           |
| warning / soft                   | #805200 / #FFF4D6           |
| negative / soft                  | #B22D3C / #FBECEF           |

Noto Sans Thai variable font self-host ผ่าน next/font/local, weights 400–600 ที่ประกาศใช้; fallback Tahoma/system-ui/sans-serif. Font source จาก google/fonts พร้อม OFL ใน `src/app/fonts/`. Body 16px/1.6, labels 14px, secondary 13px, headings 24/18/16px. Metric 32px desktop และ 28px ที่พื้นที่แคบ; tabular numerals, จำนวนเงินสองตำแหน่งสม่ำเสมอ ไม่มีการตัดยอดเป็น M หรือ ellipsis

Spacing หลัก 4/8/12/16/24/32/48px. Radius controls 8px/panels 12px. Control ≥44px, primary mobile ≥48px. ปกติใช้เส้นแบ่ง; shadow เฉพาะ dialog. Focus ring 3px/offset 3px, selection/caret/scrollbar ใช้ palette เดียวกัน. Transition 150ms และปิดเมื่อ reduced-motion

## Composition และ components

- AppShell: sticky desktop sidebar, mobile bottom navigation; content fluid ถึง 1264px รวม padding. Mobile <768px; tablet 768–1023px; desktop ≥1024px
- MonthPicker ใช้ native month input และแสดงชื่อเดือนไทย/ค.ศ. ในหัวเรื่อง; native picker เองขึ้นกับ locale ของ browser/OS
- Month summary แยก S, expense budget remaining, C; income strip แยก salary/extra/unallocated
- Budget rows แยก expense/saving; progress มี accessible text และคำว่าเกิน/เหลือ/ถึงแผน. Saving ถึงแผนใช้ positive ไม่ negative
- Budget editor desktop แทรกใน section เดิม; mobile เป็น whole-month panel. Preview รวม draft และแจ้งเกิน salary โดยไม่บล็อก save
- EntryPanel เป็น native modal dialog: desktop ด้านข้าง, mobile เต็ม viewport, visualViewport resize, sticky actions, trap/return focus และ dirty confirmation
- MoneyInput เป็น string ขณะกรอก/inputMode=decimal; parse แบบ exact ก่อนส่ง integer satang. ไม่จัด comma ระหว่างพิมพ์จึงไม่กระโดด caret/ไม่ตัด IME
- CategorySelect แยก kind; archived option มีเฉพาะหมวดเดิมของรายการที่กำลังแก้. Transaction rows wrap notes/names, amount ชิดขวา, mobile actions อยู่แถวถัดไป
- Settings แยก general/categories ให้เห็นครั้งละ section; เรียงด้วยปุ่มขึ้น/ลงที่มีชื่อ accessible ไม่ต้องลาก
- Notice status/error, skeleton loading, EmptyState, field summary/inline errors และ native confirm dialog ใช้งานจริง. ไม่มี loading totals ที่แทนข้อมูลยังไม่มาด้วยศูนย์

## หลักฐานและข้อจำกัด

ตรวจ 320–1440px, 200% CSS zoom, ข้อมูลไทยยาว/27 หมวด/โน้ต 500 code points/จำนวนเงินเพดาน และ keyboard focus ใน Chromium. ค่า contrast และข้อจำกัดอุปกรณ์จริงดู verification. ไม่ถือเป็นการตรวจทุกหน้าของ Phase 2/3 หรือ WCAG certification. Impeccable context launcher ไม่พร้อม (engine ไม่ได้ติดตั้ง); ใช้ PRODUCT, D01 และ UX-UI-DESIGN ที่มีอยู่โดยตรง ไม่สร้างทิศทางสุ่มใหม่

## Phase 3 — Trends (1 ธันวาคม 2026)

คง tokens และ D01 เดิมทั้งหมด. `/trends` มี 2 มุมมองใช้จ่าย/เงินเก็บและพอร์ต, ช่วง 12 เดือนหรือปี ค.ศ., category selector, สูตร disclosure และ SnapshotForm เดิม. ChartWithTable ใช้ native SVG bar/line ไม่มี library เพิ่ม; primary/positive/muted และเส้นประ+ขนาดจุดแยกซีรีส์. เงินหน่วยบาท, rate เป็น %, ตารางแสดงค่าจริงทุกเดือนรวม N/A. Bar มีฐาน 0 และ remaining แสดงค่าติดลบได้; snapshot gap ไม่ลากเส้นข้าม.

SVG อยู่ใน region เลื่อนแนวนอนได้บนมือถือเพื่อรักษาขนาด label; ตารางอยู่ใน region แยกกัน ไม่มี page overflow. จุดข้อมูล focus/click แสดงข้อความไทย role=status; ตารางอ่าน/แตะได้โดยไม่ต้อง hover. Line hit area ขยายและรองรับ keyboard focus. กราฟไม่ animate จึงไม่รบกวน reduced motion. ไม่มี dual axis, donut หรือ theme ใหม่. ภาพและขอบเขตตรวจจริงดู docs/phase-3-verification.md.
