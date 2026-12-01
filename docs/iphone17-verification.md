# iPhone 17 responsive adaptation

วันที่ 1 ธันวาคม 2026 (Asia/Bangkok). ปรับต่อจาก UI redesign เดิม โดยคง palette, ฟอนต์ และพฤติกรรมการเงินปัจจุบัน รวมถึงสูตรยอดเหลือและ icon หมวดที่มีอยู่ก่อนงานนี้

## Target และการเปลี่ยนแปลง

ใช้โปรไฟล์ `iPhone 17` ที่ติดตั้งมากับ Playwright: screen 402×874 CSS px, DPR 3, Safari viewport แนวตั้ง 402×681 และ landscape 756×352. เป็นขนาดสำหรับทดสอบที่เผื่อ browser chrome ไม่ใช่การอ้างว่าเว็บมีพื้นที่ 874px เต็มจอทุกครั้ง. จอจริงอ้างอิง [Apple technical specifications](https://www.apple.com/iphone-17/specs/)

- เพิ่ม `viewport-fit=cover`, คง pinch zoom และรองรับ safe-area ทั้งสี่ด้าน แถบ Home และ browser/visual viewport
- Header และตัวเลือกเดือนกระชับ; label ยังคงเข้าถึงได้ การ์ดยอดสำคัญเต็มแถวและยอดใช้จ่าย/เก็บวางคู่กันได้เมื่อจำนวนเงินพอดี
- เงินยอดยาวอย่างน้อย 11 ตัวบนมือถือเปลี่ยน summary เป็นหนึ่งคอลัมน์; จอแคบกว่า 375px ใช้เกณฑ์ 10 ตัว ไม่ย่อหรือซ่อนยอด
- ย้ายปุ่มแก้เงินเดือนสู่หัวข้อรายได้ จัดแถวรายหมวดและ transaction metadata/actions ให้กระชับขึ้น
- ตารางค่าจริงของแต่ละกราฟเปิด/ซ่อนด้วยปุ่มบนมือถือ; desktop แสดงตารางตามเดิม
- ปุ่มและ dropdown สำหรับสัมผัสมีขนาดอย่างน้อย 44px; dropdown 48px พร้อมลูกศร SVG และยังใช้ native select picker
- ฟอร์มเต็มจอปรับ safe-area และติดตาม visualViewport resize/scroll; export buttons วางเป็น grid บนมือถือ; bottom navigation ใช้แถวสั้นลงใน landscape

## การตรวจ

`tests/browser/iphone17.spec.ts` รัน WebKit ด้วย touch/mobile/DPR 3 และข้อมูลสมมติที่ intercept ใน browser ไม่เขียนข้อมูลลง production. ครอบคลุม month, transactions, trends, portfolio, settings, categories ทั้ง portrait/landscape, ยอดเงินสูงสุด, summary อ่านเต็มบรรทัด, touch targets ของ navigation/dropdown, viewport metadata, เปิด/ซ่อนตารางจริง และปุ่มบันทึกในฟอร์มเมื่อพื้นที่ลดเหลือ 402×380

ชุด browser เดิมยังตรวจ 320–1440px, 200% CSS zoom, keyboard, dirty confirmation, CRUD, snapshot, recurring และ errors. การย่อ viewport ของฟอร์มเป็นการตรวจความทนของ layout ไม่ใช่การจำลองคีย์บอร์ด iOS จริง

ภาพใหม่: `.impeccable/review/iphone17/` (WebKit 15 ภาพ), `.impeccable/review/iphone17-regression/` (Chromium regression). รูปแบบ full-page capture แสดง fixed navigation ตรงท้าย viewport แรกตามพฤติกรรม browser screenshot. หลักฐาน Phase 1–3 และ UI redesign ก่อนหน้านี้คงไว้

## ผลและข้อจำกัด

Next.js production build/TypeScript, OpenNext Worker build, lint และ unit tests 49 เคสผ่าน. ผล browser รอบยืนยันและ independent review บันทึกท้ายเอกสารหลังจบ

ยังไม่ได้ทดสอบบน iPhone เครื่องจริง: browser chrome, notch/Home indicator และคีย์บอร์ดจริงอาจมีรายละเอียดต่างจาก WebKit จำลอง. ไม่ปิดการซูมและไม่อ้างเป็น WCAG certification. Impeccable CLI detector ยังใช้ไม่ได้เพราะ engine ไม่ได้ติดตั้ง ใช้การตรวจภาพ source และ assertions แทน

รอบยืนยัน: browser tests 7 เคสผ่าน รวม WebKit iPhone 17; compiled Worker checks 215 ข้อผ่าน. Independent reviewer/documenter ไม่สำเร็จเพราะ usage limit จึงตรวจภาพและปรับเอกสารในแชตหลักแทน ไม่อ้างว่าได้รับ independent approval.
