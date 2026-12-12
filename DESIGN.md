---
name: MyMoney
description: ระบบภาพสำหรับจัดสรรเงินรายเดือนภาษาไทย
colors:
  canvas: "#f2faf8"
  surface: "#ffffff"
  surface-muted: "#e6f5f1"
  text: "#0f2a2e"
  muted: "#486568"
  border: "#cfe6e0"
  control: "#6f9594"
  primary: "#0f766e"
  primary-hover: "#0b5d57"
  primary-soft: "#dcf4ef"
  positive: "#15803d"
  positive-soft: "#edf8f1"
  warning: "#92400e"
  warning-soft: "#fff3d6"
  negative: "#be123c"
  negative-soft: "#fde8ec"
typography:
  headline:
    fontFamily: "Manrope, IBM Plex Sans Thai, Tahoma, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.4
  headline-mobile:
    fontFamily: "Manrope, IBM Plex Sans Thai, Tahoma, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.4
  title:
    fontFamily: "Manrope, IBM Plex Sans Thai, Tahoma, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Manrope, IBM Plex Sans Thai, Tahoma, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Manrope, IBM Plex Sans Thai, Tahoma, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.5
  metric:
    fontFamily: "Manrope, IBM Plex Sans Thai, Tahoma, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.025em"
  metric-compact:
    fontFamily: "Manrope, IBM Plex Sans Thai, Tahoma, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.025em"
rounded:
  control: "8px"
  surface: "16px"
  tag: "6px"
  segmented: "10px"
  dock: "32px"
  dock-item: "28px"
spacing:
  step-4: "4px"
  step-8: "8px"
  step-12: "12px"
  step-16: "16px"
  step-20: "20px"
  step-24: "24px"
  step-32: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  button-danger:
    backgroundColor: "{colors.negative}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    width: "100%"
  nav-item:
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "12px"
  entry-tag:
    backgroundColor: "{colors.surface-muted}"
    rounded: "{rounded.tag}"
    padding: "2px 8px"
  surface:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.surface}"
    padding: "24px"
  metric-featured:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.surface}"
    padding: "24px"
    typography: "{typography.metric}"
  section-tabs:
    backgroundColor: "{colors.surface-muted}"
    rounded: "{rounded.segmented}"
    padding: "4px"
  income-strip:
    backgroundColor: "{colors.surface}"
    padding: "20px 24px"
---
# Design System: MyMoney

## Overview

MyMoney เป็นเครื่องมือจัดสรรเงินรายเดือนภาษาไทยในโหมด Operate: เห็นสถานะการเงิน อ่านยอด และลงมือทำต่อได้ในพื้นที่เดียว ใช้ palette Fresh Teal (โทนสว่าง เหมาะกับการเงิน) และ Manrope คู่กับ IBM Plex Sans Thai ที่ self-host ไม่สร้างชื่อแบรนด์หรืออุปมาใหม่

หน้าจอใช้ความต่างของตัวเลข น้ำหนักหัวข้อ เส้นขอบ และแนวจัดวางร่วมกัน เพื่อแยกเงินใช้จ่าย เงินเก็บ/ลงทุน และมูลค่าพอร์ตอย่างชัดเจน สีช่วยอธิบายสถานะพร้อมข้อความเสมอ

**Key Characteristics:**
- ลำดับข้อมูลทางการเงินชัดเจน
- พื้นขาวบน canvas อ่อน ใช้เส้นขอบสร้างระดับ
- ภาษาไทยและจำนวนเงินอ่านได้ทั้งมือถือและ desktop

เอกสารนี้ merge/refresh ระบบที่ใช้งานหลัง UI redesign วันที่ 1 ธันวาคม 2026 จาก `src/app/globals.css`, `src/app/layout.tsx`, `src/components/ui/presentation.tsx` และหน้าจอจริงใน `src/components/` ค่าใน frontmatter เป็น token หลัก; sidecar เก็บส่วนขยาย ไม่มี North Star แบบอุปมาเพราะไม่ได้กำหนดไว้

## Colors

ใช้ palette Fresh Teal: light theme โทนมิ้นต์สว่างและ dark theme teal เข้ม สี primary สำหรับการกระทำและยอดสำคัญ สีสถานะไม่แทนความหมายของข้อความ

### Primary
- **Primary / Primary hover / Primary soft:** ปุ่มหลัก navigation ที่เลือก และ summary ยอดเหลือ

### Secondary
- **Positive / Positive soft:** เงินเก็บ/ลงทุนและสถานะถึงแผน
- **Warning / Warning soft:** ข้อควรตรวจ เช่น จัดสรรเกินเงินเดือน
- **Negative / Negative soft:** รายจ่ายเกินงบ ข้อผิดพลาด และปุ่มลบ

### Neutral
- **Canvas / Surface / Surface muted:** พื้นหน้า พื้น panel และพื้นที่สถานะรอง
- **Text / Muted:** เนื้อหาหลักและคำอธิบาย
- **Border / Control:** เส้นแบ่งพื้นผิวและขอบช่องกรอกที่ชัดกว่า

**The Financial Meaning Rule.** สี positive ใช้กับเงินเก็บและความสำเร็จของแผน; negative ใช้กับรายจ่ายเกินงบ พร้อมคำอธิบายสถานะ ไม่ตีความเงินเก็บเป็นรายจ่าย

## Typography

**Display Font / Body Font:** Manrope variable สำหรับตัวเลขและอังกฤษ คู่กับ IBM Plex Sans Thai สำหรับภาษาไทย (400/500/600) โหลดแบบ self-host ผ่าน `next/font/local` และ CSS variables; fallback Tahoma/system-ui/sans-serif; ฟอนต์และใบอนุญาต OFL อยู่ใน `src/app/fonts/` ตัวเลขใช้ tabular numerals เพื่อให้ยอดเงินและตารางตรงแนวกัน

### Hierarchy
- **Headline:** ชื่อหน้า 28px desktop / 24px mobile
- **Title:** หัวข้อ section 20px; หัวข้อย่อย 16px
- **Metric:** 36px desktop / 30px พื้นที่แคบและ mobile, น้ำหนัก 600
- **Body:** 16px/1.6, ย่อหน้าไม่เกิน 72ch
- **Label:** 14px; รายละเอียด navigation มือถือและข้อมูลรอง 13px (เดิม 12px; ปรับขึ้นเพื่ออ่านสระ/วรรณยุกต์ไทยได้)

**The Money First Rule.** จำนวนเงินใช้ tabular numerals และ formatMoney; ยอดเงินจริงแสดงสองตำแหน่ง ไม่ย่อเป็น M หรือซ่อนด้วย ellipsis ปรับ grid ให้รองรับความกว้างก่อน

## Layout

- AppShell ใช้ sidebar กว้าง 224px ตั้งแต่ 1024px; ช่วง 1024–1199px ลดเหลือ 192px ต่ำกว่า 1024px ใช้ bottom navigation สี่รายการ พร้อม safe-area และที่ว่างท้าย main
- main กว้างสูงสุด 1344px รวม padding ซ้าย/ขวา 32px จึงเหลือ content 1280px ช่วง 768–1199px padding 24px; ต่ำกว่า 768px padding แนวนอน 16px
- PageHeader รวมชื่อหน้า คำอธิบาย ตัวเลือกเดือน และปุ่มหลัก; wrap ตามพื้นที่ ไม่ใช้คำตกแต่งเหนือหัวข้อ
- จังหวะระหว่างส่วน 24px; surface desktop padding 24px, mobile 20px แนวตั้ง/16px แนวนอน; budget/chart grid gap 24px ลดเป็น 16px บนมือถือ
- หน้าเดือน: งบรายจ่ายเหลือ/เกิน → ใช้จ่ายแล้ว → เก็บ/ลงทุนแล้ว ในสามคอลัมน์เท่ากัน; ตามด้วยรายได้และการจัดสรรเต็มแถว; budget expense/saving สองคอลัมน์เท่ากันตั้งแต่ 1200px; รายการล่าสุดเต็มแถวด้านล่าง
- mobile summary ใบแรกเต็มแถว แล้วอีกสองใบ; ถ้า formatted amount ยาวอย่างน้อย 10 ตัวให้ stack ทั้งชุด ช่วง 768–1399px stack เมื่อยาวอย่างน้อย 12 ตัว แนวโน้มใช้ summary คอลัมน์เดียวบนมือถือ
- ข้อมูลรายหมวดและรายการใช้แนวยอดร่วมกัน mobile ให้ชื่อหมวด/metadata/actions แยกแถวและ wrap ได้ กราฟกับตารางมี scroll region ของตนเอง

## Elevation & Depth

พื้นขาวบน canvas อ่อนและเส้นขอบสร้างระดับ Surface ปกติไม่มีเงา Dialog ใช้ `0 16px 64px #0f2a2e30` และ backdrop `#0f2a2e66`

**The Border Before Shadow Rule.** พื้นผิวปกติใช้สีและเส้นขอบสร้างระดับ ใช้เงาเฉพาะ dialog

## Shapes

Surface และ dialog โค้ง 16px; controls 8px; tag 6px และ segmented group 10px Entry panel desktop โค้งเฉพาะมุมซ้าย และเต็ม viewport แบบมุมตรงบน mobile ใช้ border 1px กับพื้นผิว/controls

## Components

- **Buttons:** primary สีน้ำเงิน, secondary พื้นขาว, danger สี negative; สูงอย่างน้อย 44px, padding 9px 16px; primary action บน mobile ที่กำหนดสูง 48px Hover เปลี่ยนพื้น/ขอบ, focus ring 3px offset 3px, disabled ลด opacity เป็น 0.6
- **Inputs / Fields:** label 14px อยู่เหนือช่อง พื้นขาว ขอบ control, padding 10px 12px สูงอย่างน้อย 44px MoneyInput เก็บ string ขณะพิมพ์และ parse exact เป็นสตางค์ ไม่แทรก comma ระหว่างกรอก ช่องผิดพลาดมีข้อความและขอบ negative
- **Navigation / Selection:** sidebar item มี icon และชื่อ; selected ใช้ primary soft กับ primary text และ aria-current Mobile เปลี่ยนเป็น bottom navigation Section tabs/segmented ใช้พื้น muted และปุ่มที่เลือกพื้นขาว ไม่ใช่ chip ตกแต่ง
- **Cards / Containers:** Surface เป็นกรอบร่วม SectionHead จัดหัวข้อ คำอธิบาย และ action โดย wrap ได้ Toolbar ใช้ label จริงและ controls จัดแนวล่างร่วมกัน
- **MetricCard:** label → ยอด → detail; tone default/featured/positive/over ส่วนเดือนไฮไลต์ยอดเหลือหนึ่งใบ สถานะเกินใช้ negative soft พร้อมคำว่าเกินงบ
- **Income allocation strip:** เงินเดือน รายได้เสริม และยังไม่จัดสรร แยกสามช่องบนจอกว้าง มีเส้นแบ่ง บนมือถือเรียงเป็นแถว label/yอดและแยก action แก้เงินเดือน
- **Budget / Transaction rows:** ใช้ progress พร้อม accessible text แยก saving ถึงแผนออกจาก expense เกินงบ TransactionList ใช้ amount ชิดขวา metadata/tag และ actions ในแนวร่วมกัน ข้อความยาว wrap
- **Entry / Forms:** native dialog มีหัวข้อ ปุ่มปิด และ sticky actions desktop panel 520px mobile เต็ม viewport คง focus trap/return, visualViewport, dirty confirmation และ idempotent mutation เดิม Budget editor ตั้งแต่ 1024px อยู่ในหน้า ต่ำกว่านั้นใช้ panel
- **Feedback / Settings:** Notice แยก status/error, EmptyState ให้ทางไปต่อ, Loading แสดง skeleton ไม่ปลอมยอดเป็นศูนย์ Settings แยกทั่วไป/หมวด พร้อม drag handle 44px ที่ใช้ keyboard ขึ้น/ลงได้ SnapshotForm แยกมูลค่าพอร์ตสิ้นเดือนจากยอดเก็บระหว่างเดือน ExportPanel ระบุขอบเขตข้อมูลและสถานะกำลังเตรียมไฟล์
- **ChartWithTable:** native SVG bar/line คู่กับตารางค่าจริง ไม่เพิ่ม chart library แยกซีรีส์ด้วยสี/เส้นประ/จุด; bar ฐานศูนย์ snapshot gap ไม่ลากข้าม มี keyboard focus/click status และคำอธิบายสูตร ไม่มี dual axis/donut หรือ animation ของกราฟ
- **Motion:** transition สี/พื้น/ขอบ 180ms ease-out; ปิด transition/animation และ smooth scrolling เมื่อ prefers-reduced-motion

- **Add entry button (`.fab`):** ปุ่มหลัก "เพิ่มรายการ" เป็นปุ่มเดียวใน DOM; บนจอ <1024px ลอยเหนือ dock ด้านขวา (fixed, ขอบ canvas 2px, ไม่มีเงา, radius dock-item) บนเดสก์ท็อปอยู่ใน page header เมื่อเปิดฟอร์มให้โฟกัสช่องจำนวนเงินทันที
- **Toast:** ข้อความสั้นหลังบันทึก/ลบ อยู่ใน live region ที่ mount ตลอด (`role=status`) บนมือถืออยู่ด้านบน เดสก์ท็อปอยู่ด้านล่าง หายเองใน 4.5 วินาที (ข้อผิดพลาด 9 วินาที) มีปุ่มปิด ไม่ใช้แทนข้อผิดพลาดของฟอร์ม
- **Month stepper:** ‹ เดือน › ใช้เปลี่ยนเดือนทีละหนึ่ง; ช่องเลือกเดือนใช้ `type=month` และมีช่องข้อความ `YYYY-MM` ที่มองเห็นเมื่อเบราว์เซอร์ไม่รองรับ แนวโน้มปิดการถอยก่อน ธ.ค. 2026
- **Discard / confirm dialogs:** การทิ้งการแก้ไขและยืนยันข้ามเดือนใช้ `ConfirmDialog` ที่ปุ่มบอกการกระทำ ("ลบรายการ", "ทิ้งการแก้ไข") ไม่ใช้ `window.confirm`; ยกเว้น guard เปลี่ยนหน้าและ `beforeunload`

- **Mobile-first (iPhone 17, 402pt):** หัวหน้าบนมือถือเหลือชื่อหน้า + ‹ เดือน › (ปุ่ม "เดือนปัจจุบัน" ปรากฏเมื่อดูเดือนอื่น); ตัวกรองรายการใช้ segmented ประเภท + หมวดหนึ่งแถว; หมวดในฟอร์มเพิ่มรายการเป็น chip แตะครั้งเดียว (ฟอร์มเรียง ประเภท → หมวด → จำนวนเงิน → วันที่ พร้อมปุ่ม วันนี้/เมื่อวาน); แถวรายการทั้งแถวแตะเพื่อแก้ไข; dock สูง 56px; การ์ดสัดส่วนหมวดซ้ำกับตารางงบจึงซ่อนบนจอ <1024px; รองรับ Home Screen (manifest, apple-icon, theme-color)

## Do's and Don'ts

### Do:
- **Do** ใช้ PageHeader, SectionHead, MetricCard และ Toolbar ที่มีอยู่ก่อนสร้างรูปแบบใหม่
- **Do** รักษาชื่อหน้า ตัวเลือกเดือน และการกระทำหลักเป็นชุดเดียวกัน; แสดงสถานะก่อนรายละเอียด
- **Do** คง label ที่เข้าถึงได้ เป้าหมายกดอย่างน้อย 44px และ focus ring
- **Do** รองรับข้อความไทยยาว ยอดเงินเพดาน สถานะว่าง และ reduced motion

### Don't:
- **Don't** ใช้สีเพียงอย่างเดียวอธิบายสถานะหรือเปลี่ยนความหมาย expense/saving
- **Don't** เพิ่มเงาบน surface ปกติหรือเพิ่มสี/font นอก palette Fresh Teal
- **Don't** ย่อหรือตัดยอดเงินเพื่อรักษา grid หรือทำให้ทั้งหน้าเลื่อนแนวนอน

หลักฐานปัจจุบัน: `docs/ui-redesign-verification.md` และ `.impeccable/review/` (22 ภาพ: month/transactions/trends/portfolio/settings/categories ที่ 375/552/1440px, entry ที่ 375/1440px, month-long/empty ที่ 375px) ผล lint, typecheck, 44 unit tests, Worker build และ 6 browser tests อ้างจากรายงานนั้น ไม่ใช่การรันใหม่ในรอบเอกสารนี้

ประวัติที่ยังเก็บอ้างอิง: `docs/verification.md` คือ Phase 1 (320–1440px, 200% CSS zoom, ชื่อไทยยาว/27 หมวด/โน้ต 500 code points/ยอดเพดาน/keyboard); `docs/phase-3-verification.md` คือ Phase 3 Trends วันที่ 1 ธันวาคม 2026 ไม่ใช่หลักฐาน layout redesign ปัจจุบัน ค่าเดิม h1/h2 24/18px, metric 32/28px, panel 12px, main 1264px และ transition 150ms เป็นประวัติที่ถูกแทนที่แล้ว

ขอบเขต: Chromium กับ viewport จำลอง ไม่ใช่ WCAG certification หรือการตรวจอุปกรณ์จริงทุกชนิด Native date/month ขึ้นกับ browser/OS Impeccable CLI context/detector ใช้ไม่ได้เพราะ engine ไม่ได้ติดตั้ง; ไม่อ้างว่าผ่าน detector รายละเอียด PRODUCT.md ที่ยังกล่าวว่าไม่มีแอป/โค้ดหน้าจอและ UI ไทยเป็นข้อเสนอล้าสมัย เก็บเป็น drift ที่ต้องแก้แยกจากเอกสาร visual system นี้


## iPhone 17 adaptation — 1 ธันวาคม 2026

อ้างอิงกฎ responsive ปัจจุบันใน CSS และ `docs/iphone17-verification.md`: viewport-fit=cover พร้อม safe-area สี่ด้านและเปิด zoom ตามปกติ. Mobile surface padding 16px, SectionHead 18px, secondary metric 24px, featured/trends metric 30px. Summary stack เมื่อยอดยาวอย่างน้อย 11 ตัว; จอ ≤374px ใช้เกณฑ์ 10 ตัว; tablet กฎ 12 ตัวคงเดิม. กฎนี้แทนรายละเอียด mobile ก่อนหน้า

ปุ่มแก้เงินเดือนอยู่หัวข้อรายได้. Mobile budget แยกชื่อ/สถานะกับยอด/progress เป็นสองแถว; metadata/actions ของ transaction อยู่แถวร่วมกัน ยกเว้นจอแคบ. Select สูง 48px ใช้ CSS chevron จาก token และ native picker. ตารางกราฟเปิด/ซ่อนด้วยปุ่ม aria-expanded/controls ทั้งบนมือถือและ desktop. Export เป็นสองคอลัมน์บนมือถือ. Dialog ติดตาม visualViewport resize/scroll; landscape จอเตี้ยใช้ navigation แนวนอนเป้าสัมผัส 44px

## แนวโน้ม — ธันวาคม 2026

หน้าแนวโน้มเริ่มช่วงข้อมูลที่ธันวาคม 2026 สรุปยอดก่อนกราฟ ตารางรายละเอียดเปิด–ปิดได้ทุกขนาดหน้าจอ ตัวกรองเรียงคอลัมน์เดียวบนมือถือ กราฟหลักกว้างกว่ากราฟเปรียบเทียบบน desktop โดยใช้ palette และ typography เดิม


## Phase 1 approved foundation — 1 December 2026

Scope: existing React shared components and global CSS only. No page markup, financial semantics, data flow, or navigation changes. This section defines the approved token implementation; the existing Thai font, light palette, border-led surfaces, type hierarchy and responsive layout remain authoritative.

### Semantic colors (CSS variables)

Dark mode follows `prefers-color-scheme` only. Declare `color-scheme: light dark`, then `dark` in the dark media query; no manual toggle or persisted preference. Canvas, surface, and muted surface form the depth hierarchy. All authored CSS colors reference variables, including selection, overlay and inverse text. Selects retain native selection behavior with a theme-aware CSS chevron using existing variables.

| Variable | Light | Dark |
|---|---|---|
| `--canvas` | #f2faf8 | #0a1b1e |
| `--surface` | #ffffff | #102a2d |
| `--surface-muted` | #e6f5f1 | #173a3d |
| `--text` | #0f2a2e | #e9f6f4 |
| `--muted` | #486568 | #a9c6c6 |
| `--border` | #cfe6e0 | #2b4f52 |
| `--control` | #6f9594 | #7fa6a5 |
| `--primary` | #0f766e | #5eead4 |
| `--primary-hover` | #0b5d57 | #99f6e4 |
| `--primary-soft` | #dcf4ef | #14444a |
| `--positive` | #15803d | #6ee7a0 |
| `--positive-soft` | #edf8f1 | #12382a |
| `--warning` | #92400e | #fbbf5c |
| `--warning-soft` | #fff3d6 | #3d3216 |
| `--negative` | #be123c | #fda4af |
| `--negative-soft` | #fde8ec | #43212c |
| `--on-primary` | #ffffff | #06302c |
| `--on-primary-muted` | #e6fbf7 | #06302c |
| `--danger-fill` | #be123c | #be123c |
| `--danger-hover` | #9f1239 | #9f1239 |
| `--on-danger` | #ffffff | #ffffff |
| `--selection` | #b8ece2 | #1f5a58 |
| `--backdrop` | #0f2a2e66 | #031012b3 |
| `--shadow-color` | #0f2a2e30 | #00000066 |
| `--chart-remaining` | #a9c7c2 | #7fa6a5 |

Normal text, placeholders and status text target ≥4.5:1 against their actual surfaces. Functional control boundaries and focus indicators target ≥3:1. Decorative surface separators (`--border`) are deliberately quiet, do not identify controls, and are exempt from the non-text contrast requirement. Controls use `--control`; selected controls use primary plus a label/state. Income/savings use positive, expense/overspend negative, warning warning, always with text. Filled danger actions use their own fill and inverse foreground so readable status text is never reused as a dark-mode button background.

### Type, spacing, radius, border and elevation tokens

| Tokens | Values / role |
|---|---|
| `--text-xs`, `--text-nav`, `--text-sm`, `--text-body` | 13, 13, 14, 16px; metadata, mobile navigation, labels, body |
| `--text-subtitle`, `--text-title`, `--text-headline-mobile`, `--text-headline` | 18, 20, 24, 28px |
| `--text-metric-compact`, `--text-metric` | 30, 36px |
| `--weight-body`, `--weight-label`, `--weight-strong` | 400, 500, 600 |
| `--leading-body`, `--leading-label`, `--leading-heading`, `--leading-metric` | 1.6, 1.5, 1.4, 1.3 |
| `--tracking-heading`, `--tracking-metric` | -0.02em, -0.025em |
| `--space-1` through `--space-10` | 4, 8, 12, 16, 20, 24, 28, 32, 36, 40px |
| `--space-half`, `--space-1-5` | Existing 2px and 6px detail spacing |
| `--space-section` | `--space-6` (24px) |
| `--radius-dot`, `--radius-detail`, `--radius-tag`, `--radius-control`, `--radius-segmented`, `--radius-surface` | 2, 4, 6, 8, 10, 16px |
| `--border-width`, `--focus-width`, `--focus-offset` | 1px, 3px, 3px |
| `--shadow-overlay` | 0 16px 64px `--shadow-color`; dialog only; surfaces have no shadow |
| `--control-height`, `--control-height-mobile` | 44px / 48px |
| `--opacity-disabled` | 0.6; disabled controls retain their state without hover/active feedback |

All financial numerals use tabular figures, including shared inputs, metrics and definition values. Never truncate amounts. Retain documented breakpoint grids and money-length wrapping.

### States, rhythm and motion

- PageHeader separates title/description from controls; SectionHead wraps actions with the heading; Toolbar aligns field baselines. Existing content and order are preserved.
- Buttons and inputs use functional borders, visible focus with offset, hover feedback only when enabled, and distinct pressed feedback without moving the layout. Disabled controls use a neutral cursor; no false loading cursor.
- `--motion-fast`: 120ms for pressed feedback; `--motion-standard`: 180ms for color/background/border; `--ease-out`: ease-out. No entrance animations or chart animation. Reduced motion disables transitions, animations and smooth scrolling.
- Notice uses a full 1px border, semantic surface and readable text. EmptyState uses a restrained shared icon, title, explanation and existing actions.
- Extend existing Loading only: `layout="month"`, `"transactions"`, `"shell"`, `"form"` or default `"summary"`. Month reserves hero + budget panels; transactions reserve filters + totals + rows; shell reserves navigation + header + content; form reserves fields. Existing nested form callers get form skeletons from their container without edits. Screen-reader loading status remains available; visible loading uses skeletons only. No shimmer; reduced motion is naturally respected.
- Native dialog behavior, focus management, visualViewport handling, dirty confirmation and mutation behavior remain unchanged. Shared dialog header/actions receive consistent spacing and semantic surfaces.

Browser theme-color metadata is omitted: CSS variables cannot be resolved in the HTML meta color value, and a fixed light value conflicts with automatic dark mode.


## Batch 1 dashboard pilot — approved

The hero now conforms to the existing system: remaining expense budget/overspend first, spending second, savings/investment third, followed by salary/extra income and a separate income-remaining explanation. Existing financial fields/calculations are preserved. The 24px hero radius, gradient, oversized income type and visible promotional heading are removed; no visual exceptions or new tokens are retained. Existing SectionHead and MetricCard supply the hierarchy. The accessible region name “ทุกบาท มีภาพรวม” is preserved by explicit user decision, without displaying that promotional heading. Future recurring amounts included in totals remain visible with count and amount. Budget rows, icons and recent transactions follow the approved rollout.


## Batch 1 approved dashboard rollout

Uses existing tokens only. Budget rows emphasize recorded amounts at the title size, with plan/remaining at label size; overspend retains explicit เกินงบ text. Row minimum height follows two control heights plus section spacing, expanding for wrapped Thai names. Category SVGs keep existing mapping, paths and stroke, with shared 32px neutral containers and 20px artwork. Recent entries use aligned category/amount and date/type/action tracks inside the month view only; note text is quieter, income/expense/savings retain visible type labels. All month monetary text inherits tabular numerals. Existing SectionHead, EmptyState and Notice are used throughout. Month loading mirrors three metrics, income/category panels, representative four expense/two saving rows and five recent placeholders (the existing recent-entry cap). Actual category counts/content may change loaded height. No new token, financial rule or wrapper component is introduced.


## Batch 2 transactions pilot — approved

Existing shared select styles now apply appearance:none and explicit control-height tokens so WebKit honors 44px/48px targets. The CSS chevron is functional geometry using the existing muted color, spacing and size variables; native selection behavior is retained. Existing Toolbar stacks filters full-width on mobile. No new tokens or wrappers.

The existing TransactionList owns one category/amount track and one date/type/action track, with a full-width quieter note below; dates use semantic time markup. Separators remain per row instead of adding grouping calculations. The same shared rows keep dashboard recent entries consistent. Amounts remain tabular/right-aligned, and type text distinguishes income, expense and savings. The existing Loading transactions variant mirrors the Toolbar, totals and five representative rows. Empty, filtered-empty and error states keep existing shared components and recovery behavior. Settings categories and RecurringPanel displays now reuse this approved pattern, including SectionHead; the recurring editor uses the shared form treatment below.

## Remaining premium rollout: dialog presentation rule

While a native dialog is open, CSS locks document scrolling; the dialog retains its own scroll region. All dialog headers and primary-action rows remain reachable with sticky positioning using existing surface/border/spacing/focus tokens and safe-area insets. Native showModal, focus trap/return, Esc handling, backdrop non-dismissal, visualViewport handling, dirty checks and mutations are preserved. No new tokens are required. This rule makes the user's existing scroll-lock and action-reachability requirements explicit.

## Form measure token

`--width-form: 560px` names the existing settings/form width already used in the app. Form editors and form skeletons share this measure; it introduces no new visual size, palette, radius or behavior. This token replaces repeated width literals in form presentation only.


## Completed premium surfaces — 1 December 2026

The approved dashboard/list patterns now cover settings categories and recurring displays; shared SectionHead owns their headings. Forms keep the existing validation/submission behavior, use the shared form measure and adjacent help/error presentation. JSON backup is the primary export action; CSV formats remain secondary.

Analytics preserves all calculations and exact tables. Comparison series use hollow/dashed marks as well as token colors and labels; existing transparent 44px hit areas cover both line and bar points. Chart/table scrolling is contained on narrow screens.

Existing Loading now provides matching month, transaction, analytics/chart, settings/category, recurring and form/shell variants. Empty and error families use EmptyState and Notice; snapshot/chart statuses also use Notice. Onboarding uses SectionHead and a semantic optional-category fieldset with native checkmarks and ≥44px label targets. All monetary text inherits tabular numerals.

Invalid borders remain negative through hover/focus while the existing 3px focus ring stays visible. Recovery links have ≥44px targets; checkbox focus frames the associated label. Inline money-error descriptions use each input's existing unique ID, without changing field keys or validation. Existing motion tokens, disabled opacity and prefers-reduced-motion rules remain authoritative. Native dialog lifecycle hooks, business handlers, APIs, routes, store behavior, data flow and financial/chart calculations are unchanged.

## Motion และ sheet (มือถือ) — 12 ธันวาคม 2026

Tokens ใหม่ใน `globals.css`: `--ease-sheet` cubic-bezier(.32,.72,0,1), `--motion-sheet-in` 300ms, `--motion-sheet-out` 200ms, `--motion-press` 120ms, `--sheet-radius` 24px. Animate เฉพาะ transform/opacity; sheet ใช้เป็นรูปแบบ entry/แก้ไขบนมือถือ รายละเอียดอยู่ใน `docs/ui-standard.md`
