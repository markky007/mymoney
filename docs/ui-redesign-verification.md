# UI redesign verification

วันที่ตรวจ: 1 ธันวาคม 2026 (Asia/Bangkok)

## ขอบเขต

ปรับ shell, ภาพรวมเดือน, รายการ, แนวโน้มทั้งสองมุมมอง, ตั้งค่า/หมวดงบ, entry drawer และหัวข้อฟอร์มพอร์ต/ส่งออก โดยคง palette, Noto Sans Thai, API และสูตรการเงินเดิม

## ผลตรวจอัตโนมัติ

- `npm run lint`: ผ่าน
- `npm run typecheck`: ผ่าน
- `npm test`: 7 files, 44 tests ผ่าน
- `npm run build:worker`: ผ่าน รวม Next.js production build และ OpenNext bundle
- `WRANGLER_LOG_PATH=/tmp/mymoney-wrangler.log npm exec wrangler deploy -- --dry-run --outdir .wrangler/bundle`: ผ่าน ไม่มีการ deploy จริง
- `WRANGLER_LOG_PATH=/tmp/mymoney-wrangler.log npm run test:browser`: 6 tests ผ่าน ทดสอบกับ compiled Worker และฐานข้อมูลชั่วคราว

Browser suites เดิมครอบคลุม setup, ตั้งงบ, เพิ่ม/แก้/ลบรายการ, idempotent retry, ประวัติ, recurring, snapshot, export, errors, keyboard, 200% CSS zoom และหน้าจอเตี้ย

`tests/browser/ui-layout.spec.ts` เพิ่มข้อมูลสมมติผ่าน browser interception โดยไม่บันทึกข้อมูลลงฐานข้อมูล ตรวจ 375/552/768/1024/1440px ทุกหน้าหลัก, สอง budget panel กว้างเท่ากันและเริ่มระดับเดียวกันที่ 1440px, จอเล็กเรียงลง, summary amount ไม่ตัดบรรทัด, 27 หมวดชื่อไทยยาว, note ยาว, ยอด 99,999,999.99 บาท, สถานะเกินงบ และ no-category empty state. ยอดสูงสุดตรวจเพิ่มเติมที่ 320px

## ภาพหลักฐาน

ภาพใหม่อยู่ใน `.impeccable/review/` ใช้ข้อมูลสมมติเท่านั้น:

- `month`, `transactions`, `trends`, `portfolio`, `settings`, `categories` ที่ 375/552/1440px
- `entry-375.png`, `entry-1440.png` เป็น viewport capture ของ modal
- `month-long-375.png`, `month-empty-375.png` เป็นกรณีขอบเขต

ภาพหน้าหลักเป็น full-page capture จาก document top; bottom navigation จึงปรากฏตรงท้าย viewport แรกในภาพยาวตามวิธี capture ของ browser. ภาพ verification Phase 1–3 เดิมคงไว้ ไม่ใช้แทนหลักฐานของ redesign

## ขอบเขตการรับรอง

ตรวจใน Chromium กับ viewport จำลอง ไม่ใช่การรับรอง WCAG หรือการทดสอบอุปกรณ์จริงทุกชนิด. Native date/month input แสดงภาษาตาม browser/OS. กราฟและตารางมีพื้นที่เลื่อนแนวนอนของตัวเองเพื่อรักษาความอ่านง่าย ไม่มี page overflow

Impeccable CLI context/detector รันไม่ได้เพราะ engine 0.1.5 ไม่ได้ติดตั้ง; ใช้บริบทโปรเจกต์ การตรวจภาพ โค้ด และ browser assertions แทน ไม่อ้างว่าผ่าน detector

## Independent finish review

Reviewer แยกตรวจภาพทั้ง 22 ภาพและ source ของ UI ไม่พบปัญหา visual/usability ที่มีสาระสำคัญในขอบเขตนั้น พบเอกสาร DESIGN.md ยังอ้างกฎเก่า จึงแก้เอกสารและเพิ่ม sidecar v2 ก่อนส่ง verdict pass สำหรับรายการแก้เอกสารเพียงรายการเดียว

ผลสุดท้าย: `ship` — documentation fix resolved; UI ที่ไม่เปลี่ยนต่อจากรอบตรวจคงผล review เดิม. Verdict pass นี้ไม่ได้อ้างว่าเป็นการรันทดสอบ interaction หรือ audit UI ทั้งหมดซ้ำ. Sidecar JSON และลำดับแปดหัวข้อใน DESIGN.md ผ่าน structural validation
