# มาตรฐาน UI ของ MyMoney

ระบบปัจจุบันหลัง redesign วันที่ 1 ธันวาคม 2026 อ้างอิง token และข้อกำหนดใน `DESIGN.md`, preview ใน `.impeccable/design.json` และ CSS จริงใน `src/app/globals.css` ใช้ภาษาไทย light theme และ Noto Sans Thai self-host เดิม

## โครงสร้างร่วม

- `FinanceApp` เป็น AppShell: sidebar ตั้งแต่ 1024px (224px; ช่วง 1024–1199px 192px) ต่ำกว่านั้น bottom navigation พร้อม safe-area
- `PageHeader` รวมชื่อหน้า คำอธิบาย ตัวเลือกเดือน และการกระทำหลัก ใช้ชุดเดียวกันทุกหน้า ไม่เพิ่ม eyebrow ตกแต่ง
- main สูงสุด 1344px รวม padding ซ้าย/ขวา 32px = content 1280px ช่วง 768–1199px ใช้ 24px ต่ำกว่า 768px ใช้ 16px แนวนอน
- ลำดับทั่วไป: หัวหน้า/เดือน/การกระทำ → ตัวกรองถ้ามี → สถานะสรุป → เนื้อหาหลัก ใช้แนวซ้ายและแนวยอดร่วมกัน ไม่บังคับทุกหน้าให้มี sidebar เนื้อหา

## หน้าเดือนต้นแบบ

`src/components/budget/month-view.tsx` ใช้ลำดับ งบรายจ่ายเหลือ/เกิน → ใช้จ่ายแล้ว → เก็บ/ลงทุนแล้ว → รายได้และการจัดสรร → งบรายหมวด → รายการล่าสุด

- `MetricCard` สามใบเท่ากันบน desktop; featured เพียงใบยอดเหลือ เปลี่ยนเป็น over เมื่อเกินงบ positive สำหรับยอดเก็บ
- mobile ใบแรกเต็มแถวแล้วอีกสองใบ หากจำนวนเงินที่ format แล้วยาวอย่างน้อย 10 ตัว stack ทั้งชุด ช่วง 768–1399px ใช้เกณฑ์ 12 ตัว ไม่ตัดยอดเพื่อรักษาคอลัมน์
- income strip เต็มแถว แยกเงินเดือน/รายได้เสริม/ยังไม่จัดสรร; บน mobile เปลี่ยนเป็นแถว label กับยอด
- `budget-grid` แบ่ง expense/saving เท่ากันและเริ่มระดับเดียวกันตั้งแต่ 1200px ต่ำกว่านั้นเรียงลง รายการล่าสุดเต็มแถวด้านล่าง ไม่มีเนื้อหาประกอบคงที่ 300px
- editor งบตั้งแต่ 1024px แสดงใน section เดิม ต่ำกว่านั้นเป็น panel ทั้งเดือน preview การจัดสรรเกินเงินเดือนเตือนได้โดยไม่บล็อกบันทึก

## Components ที่ใช้ร่วมกัน

| Component / pattern | มาตรฐานการใช้ |
| --- | --- |
| `PageHeader` | ชื่อหน้า h1 28px desktop/24px mobile และคำอธิบาย 14px; primary mobile สูง 48px |
| `SectionHead` | h2 20px พร้อมคำอธิบายและ action ที่ wrap ได้ ใช้ใน month/transactions/trends/settings/snapshot/export |
| `MetricCard` | label → ยอด 36px desktop/30px compact → detail; tone default/featured/positive/over พร้อมข้อมูลความกว้าง |
| `Toolbar` | label จริงกับ filter controls จัดแนวล่าง; wrap บนจอแคบ mobile ปุ่มล้างเต็มแถว |
| `.surface` | พื้นขาว border 1px มุม 16px ไม่มีเงา padding desktop 24px / mobile 20px 16px |
| Buttons / fields | มุม 8px เป้าหมายอย่างน้อย 44px มี label/focus/error text; primary mobile ในจุดที่กำหนด 48px |
| `TransactionList` | amount ชิดขวา metadata/tag/actions อยู่ในแนวร่วม mobile แยกแถว ชื่อและ note wrap |
| `ChartWithTable` | native SVG พร้อมตารางค่าจริง region เลื่อนแยก status ที่เข้าถึงด้วย focus/click และสูตร disclosure |
| `Notice` / `EmptyState` / `Loading` | ข้อความสถานะมีความหมาย บอกทางทำต่อ แสดง skeleton ระหว่างโหลด ไม่แทนข้อมูลที่ยังไม่มาด้วยศูนย์ |
| Settings / `SnapshotForm` / `ExportPanel` | ใช้ section header และ surface เดิม แยกทั่วไป/หมวด มูลค่าพอร์ตสิ้นเดือนแยกจากยอดเก็บระหว่างเดือน บอกขอบเขต export |

## เงิน สถานะ และฟอร์ม

ใช้ `formatMoney` และ tabular numerals แสดงยอดสองตำแหน่งเต็ม ไม่ย่อเป็น M หรือ ellipsis ไม่ตีความเงินเก็บเป็นรายจ่าย สี primary ใช้กับการกระทำ positive กับเงินเก็บ/ถึงแผน negative กับรายจ่ายเกินงบ/ข้อผิดพลาด และมีข้อความประกอบสีเสมอ

MoneyInput คง string ระหว่างกรอก ใช้ decimal inputMode และ parse exact เป็นสตางค์ก่อนส่ง ไม่จัด comma ระหว่างพิมพ์ CategorySelect แยก kind และคง archived option เฉพาะหมวดเดิมของรายการแก้ไข

คง native dialog/dirty guard/idempotent mutation เดิม Entry panel desktop 520px mobile เต็ม viewport มี focus trap/return, visualViewport resize และ sticky actions Category drag handle 44px รองรับ pointer/touch และลูกศรขึ้น/ลงผ่าน keyboard

## จังหวะและการเข้าถึง

ระหว่างส่วน 24px; budget/chart grid 24px desktop/16px mobile h2 20px body 16px/1.6 label 14px Surface ใช้เส้นขอบสร้างระดับ เงาเฉพาะ dialog Focus ring 3px offset 3px transition สี/พื้น/ขอบ 180ms ease-out ปิดเมื่อ prefers-reduced-motion

ตรวจชื่อไทยยาว note ยาว จำนวนเงินเพดาน เดือนว่าง เกินงบ และ keyboard พร้อม viewport 375/552/768/1024/1440px; 320px ใช้ตรวจยอดเพดานเพิ่มเติม แยก scroll ของกราฟ/ตารางเพื่อไม่ให้เกิด page overflow

## หลักฐานและประวัติ

ผลตรวจ redesign อ้าง `docs/ui-redesign-verification.md`: lint/typecheck, 44 unit tests, Worker build/dry-run และ 6 browser tests ผ่าน ไม่ใช่การรันใหม่ในรอบเอกสารนี้ ภาพปัจจุบัน 22 ภาพอยู่ `.impeccable/review/`: month/transactions/trends/portfolio/settings/categories ที่ 375/552/1440px, entry ที่ 375/1440px, month-long/empty ที่ 375px

เก็บ `docs/verification.md` (Phase 1) และ `docs/phase-3-verification.md` (Phase 3 Trends) เป็นหลักฐานประวัติ ไม่ใช้แทนภาพ redesign ปัจจุบัน กฎเดิม overview-grid+300px, surface shadow และ eyebrow ไม่ใช่มาตรฐานปัจจุบัน ค่า panel 12px / h1 24px desktop / h2 18px / metric 32px desktop / transition 150ms ถูกแทนด้วย DESIGN.md แล้ว

ขอบเขตหลักฐานคือ Chromium กับ viewport จำลอง ไม่ใช่ WCAG certification หรือการตรวจอุปกรณ์จริงทั้งหมด Native month/date input ขึ้นกับ browser/OS; detector ไม่ได้รันเพราะ Impeccable engine ไม่พร้อม `PRODUCT.md` ยังมีข้อความก่อนพัฒนาเกี่ยวกับไม่มีแอป/ไม่มีโค้ดหน้าจอและ UI ไทยเป็นข้อเสนอ เป็น drift ที่ไม่ได้แก้ในงานเอกสารนี้


## iPhone 17 adaptation — 1 ธันวาคม 2026

อ้างอิงกฎ responsive ปัจจุบันใน CSS และ `docs/iphone17-verification.md`: viewport-fit=cover พร้อม safe-area สี่ด้านและเปิด zoom ตามปกติ. Mobile surface padding 16px, SectionHead 18px, secondary metric 24px, featured/trends metric 30px. Summary stack เมื่อยอดยาวอย่างน้อย 11 ตัว; จอ ≤374px ใช้เกณฑ์ 10 ตัว; tablet กฎ 12 ตัวคงเดิม. กฎนี้แทนรายละเอียด mobile ก่อนหน้า

ปุ่มแก้เงินเดือนอยู่หัวข้อรายได้. Mobile budget แยกชื่อ/สถานะกับยอด/progress เป็นสองแถว; metadata/actions ของ transaction อยู่แถวร่วมกัน ยกเว้นจอแคบ. Select สูง 48px ใช้ SVG chevron และ native picker. ตารางกราฟเปิด/ซ่อนด้วยปุ่ม aria-expanded/controls บนมือถือ และแสดงตามเดิมบน desktop. Export เป็นสองคอลัมน์บนมือถือ. Dialog ติดตาม visualViewport resize/scroll; landscape จอเตี้ยใช้ navigation แนวนอนเป้าสัมผัส 44px


## Mobile redesign — 12 ธันวาคม 2026 (แทนรายละเอียด entry panel ก่อนหน้า)

เป้าหมาย: เพิ่ม/แก้รายการบน iPhone ให้ใช้มือเดียวและเห็นครบโดยไม่ต้องเลื่อน กฎส่วนนี้ใช้ ≤767px เป็นหลัก desktop คง side panel 520px เดิม

- **Entry sheet** (`Modal panel`): bottom sheet โค้งบน 24px เว้นขอบบน 12px (หรือ safe-area) เห็นหน้าเดิมเป็นแถบบาง มี grab handle; ความสูงเต็ม visual viewport หักช่องว่างบน (ตำแหน่งมาจาก `--vv-height`/`--vv-top` ที่ `Modal` อัปเดตจาก `visualViewport`) ไม่ใช้ sheet ครึ่งความสูงเพราะชนกับคีย์บอร์ด iOS
- **ลำดับฟิลด์**: จำนวนเงินขนาดใหญ่ (36px, `<input inputMode="decimal">` โฟกัสอัตโนมัติ) → ประเภท (`Segmented` มี thumb เลื่อน) → หมวด (chip มีไอคอน เลื่อนแนวนอน 2 แถวเมื่อมากกว่า 4 หมวด) → วันที่ + วันนี้/เมื่อวาน → โน้ต (ช่องเตี้ยขยายตอน focus) → แถบปุ่มติดล่าง
- **MoneyInput** select ข้อความทั้งหมดเมื่อ focus เพื่อแทนที่ค่าเดิมได้ทันที (ทุกที่ที่ใช้)
- **ลบ**: ในโหมดแก้ไขมีปุ่ม "ลบรายการนี้" (เปิด `DeleteEntryDialog` เดิม) ไอคอนถังขยะในแถวซ่อนที่ ≤1023px; ไม่มี swipe-to-delete/undo
- **ปิด sheet**: ปุ่มปิด, Esc, แตะพื้นหลังด้านบน, ลากที่ handle/ส่วนหัวลง (เกิน 30% หรือ flick) ทุกทางผ่าน dirty guard เดียวกัน; ถ้ามีข้อมูลค้าง sheet เด้งกลับและขึ้น DiscardDialog ทางปิดใช้ `useExit` + `Modal closing/onExited` เพื่อเล่น exit animation
- **Focus trap**: `Modal` วน Tab ภายใน dialog เองแม้เนื้อหาไม่เลื่อน
- **งบรายหมวด**: ปุ่ม "จากงบ ฿x ✎" ในแถวงบเปิด dialog ช่องเดียว (PUT ทุกแถว เปลี่ยนเฉพาะหมวดนั้น); ตัวแก้งบทั้งเดือนมี `AllocationMeter` (จัดสรร/ยังไม่จัดสรร/เกิน + แถบ) ติดอยู่ในแถบปุ่มล่าง
- **หมวด** (≤767px): แตะทั้งแถวเปิด dialog แก้ไข; เก็บถาวร/ลบอยู่ใน dialog; ชนิดหมวดเป็น `Segmented`
- **การโหลด**: เปลี่ยนเดือน/ตัวกรองในหน้าเดิมคงเนื้อหาเดิมไว้ (opacity .55, `inert`, แถบ progress บนสุด) แทน skeleton ทั้งหน้า; เนื้อหาใหม่ fade-up 240ms
- **Motion tokens**: `--ease-sheet: cubic-bezier(.32,.72,0,1)`, sheet เข้า 300ms/ออก 200ms, press `scale(.97)` 120ms เฉพาะ `hover: none`, progress เติมด้วย `scaleX(var(--p))`, แถวรายการ fade-up stagger 30ms (สูงสุด 8 แถว), toast มี exit; `prefers-reduced-motion` ปิดทั้งหมด (timeout สำรอง 260ms ทำให้ sheet ยังปิดได้)
- **Tests**: font-size ช่องจำนวนเงินต้อง ≥16px (ไม่ใช่ =16px) เพื่อกัน iOS zoom; `tests/browser/mobile-flow.spec.ts` รันเป็น project หลัง `main` เพราะใช้ฐานข้อมูลร่วมกับ `mvp.spec.ts`
- **ยังไม่ได้ตรวจบนอุปกรณ์จริง**: Chromium/WebKit จำลองคีย์บอร์ดและ dialog ของ Safari ไม่ได้ ต้องตรวจ sheet กับคีย์บอร์ด, drag-dismiss และความลื่นบน iPhone (Safari + Home Screen)
