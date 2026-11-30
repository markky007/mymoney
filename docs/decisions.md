# Decisions — Phase 0

อัปเดต 1 ธันวาคม 2026 (Asia/Bangkok). Requirement อ้าง Spec; ข้อเสนอ UX จะมีผลเมื่อยืนยันในตารางนี้เท่านั้น ผู้ใช้ตอบยืนยัน D01 และชุดกฎ D02–D05 ในแชตที่สั่งเริ่ม Phase 0 เมื่อ 30 พฤศจิกายน 2026 ก่อนข้ามวัน

| ID / สถานะ | ข้อสรุป / เหตุผล | ผู้ตัดสินใจ / แหล่งอ้างอิง / งานที่เกี่ยวข้อง |
| --- | --- | --- |
| D01 ACCEPTED | A สมุดงบรายเดือน, ภาษาไทย, light theme; ใช้ tokens ใน UX §7 เป็นฐานตอน T11; ปี ค.ศ. | ผู้ใช้; UX §2, §3, §7; T11–T13, T15–T20 |
| D02 ACCEPTED | ล็อก expense/saving เมื่อมี budget, transaction หรือ recurring template อ้างอิง เพื่อคงความหมายประวัติ; แก้ชื่อยังสะท้อนข้อมูลเก่าตาม category ID | ผู้ใช้; Spec FR-1, UX §10; T05, T08, T16 |
| D03 ACCEPTED | Archive เก็บประวัติและงบเดิม, ไม่เติมหมวดเข้าเดือนใหม่; แก้รายการเดิมของหมวด archived ได้ แต่เพิ่มหรือย้ายรายการอื่นเข้าหมวดนั้นไม่ได้ (รวมย้อนหลัง); ปิด templates ที่อ้างถึงหมวดนั้น; รายการที่สร้างไปแล้วคงอยู่ | ผู้ใช้; Spec FR-1, UX §10; T05, T08–T10, T16, T25–T27 |
| D04 ACCEPTED | default salary เปลี่ยนเฉพาะเดือนที่ยังไม่ initialize; คัดงบจากเดือนก่อนปฏิทินโดยตรง ถ้าเดือนไม่มีเริ่มงบ 0 ไม่ข้ามไปเดือนล่าสุด; ไม่แก้งบหรือเงินเดือนของเดือนที่ initialize แล้ว | ผู้ใช้; Spec FR-2–FR-4, UX §6, §10; T07, T09, T15, T17 |
| D05 ACCEPTED | เงิน input 0–99,999,999.99 บาท; expense/saving/extra/template >0; salary/budget/snapshot เป็น 0 ได้; ห้ามติดลบ; note ≤500 Unicode code points (ไม่นับ grapheme); วันที่ default ของเดือนปัจจุบันคือวันนี้ Bangkok เดือนอื่นวันที่ 1; balance ที่คำนวณติดลบได้ | ผู้ใช้; Spec §4, §7–§8, UX §5.3, §7.2; T04–T10, T13, T19, T28 |
| D06 OPEN | เวลาสร้าง recurring ทั้งเดือน/ถึงวันจริง; ยังไม่ implement generation | ผู้ใช้; Spec FR-6/§9; รอ T25–T27, T31 |
| D07 OPEN | generation ledger, deleted occurrence, effective month ต้องสรุปก่อน Phase 2; unique template/month ใน schema เป็นเพียงฐาน ไม่ได้แก้กรณีลบแล้วฟื้น | ผู้ใช้ + Integrator; T25–T27 |
| D08 OPEN | สูตร Spec ปัจจุบัน C/(salary+extra); ยังไม่มี metrics implementation | ผู้ใช้; Spec §6/§9; T31–T32 |
| D09 OPEN | ไม่ provision R2; manual export อยู่ใน scope; automatic backup รอเลือก | ผู้ใช้; Spec §9; T35 เท่านั้น |
| D10 state ACCEPTED / charts OPEN | React local state + URL สำหรับเดือน/filters; server เป็น source of truth; ไม่เพิ่ม global store ตอน scaffold; charts เลือก T30 | Integrator (การเลือก implementation ตาม T02); Spec §3; T02, T30 |

## Foundation implementation decisions

- npm + exact direct versions + package-lock.json; Node 22–24. Next 16.4.6, React 19.3.1, OpenNext 1.20.19, Wrangler 4.169.1 รองรับกันตาม adapter peer range ที่ตรวจจาก npm. TypeScript 6.0.3 ใช้แทน 7 เพราะ typescript-eslint ปฏิเสธ TS7; ESLint 9.39.5 เพื่อให้ตรง peer ของ Next plugins (ข้อจำกัด support ดู verification)
- Route Handlers เป็น data/mutation/export boundary, ไม่ใช้ Server Actions. ทุก operation ผ่าน Access guard; mutation ต้องตรวจ Origin/JSON และ validate ซ้ำฝั่ง server
- เพิ่ม `months` และ `mutation_receipts` นอกเหนือ 6 ตาราง Spec เพื่อแยก initialized-zero และ persisted retry. Snapshot ไม่ FK กับ months เพราะกรอก snapshot ไม่จำเป็นต้องสร้างงบ/เงินเดือน
- `workers/index.ts` ครอบ OpenNext fetch ด้วย JWT guard ก่อน image/static routing; `src/proxy.ts` ป้องกัน dev และ Next requests เพิ่มเติม. ไม่พึ่ง experimental Node proxy เป็นด่านเดียวใน production
- Category kind trigger อยู่ใน custom migration และ FK เป็น RESTRICT; archive validation/service และ month initialization จะทำใน T08/T09 ไม่อ้างว่าเสร็จใน T05
- ไม่มี Cron HTTP route, real account provisioning, deployment, business CRUD หรือ feature UI ใน Phase 0

แหล่งเทคนิค: [OpenNext setup](https://opennext.js.org/cloudflare/get-started), [supported versions](https://opennext.js.org/cloudflare), [custom Worker](https://opennext.js.org/cloudflare/howtos/custom-worker), [Access JWT validation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/).
