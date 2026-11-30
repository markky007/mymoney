# Shared contracts — Phase 0

สถานะ: baseline สำหรับ T07 เป็นต้นไป; endpoint ธุรกิจด้านล่างเป็น contract ที่จะ implement ใน task นั้น ไม่ใช่ API ที่เปิดใช้แล้ว ขณะนี้มี `/api/health` ที่ตรวจ Access และ D1 จริง

## Boundaries / ownership

- `src/app/`: App Router pages และ `api/` Route Handlers; UI ห้าม import DB/server services
- `src/lib/domain/`: money, Bangkok calendar, discriminated shared types/validation ใช้ร่วม server/UI
- `src/lib/server/`: Access, same-origin guard, D1 services และ mutation replay
- `src/db/`: Drizzle schema/connection; `drizzle/`: generated SQL + custom triggers (ต้องคงทั้งสอง)
- `workers/`: outer Access guard; scheduled handler เพิ่มใน T26 หลัง D06/D07 เท่านั้น
- `tests/domain/`, `tests/integration/`, `tests/browser/`: focused tests; `tests/fixtures/` สมมติแยกจาก app startup
- `src/components/{ui,budget,transactions,trends}/`: path ที่จองไว้ตามแผน ยังไม่สร้าง components ก่อน T11

## Values and errors

HTTP JSON field ใช้ camelCase; DB snake_case. จำนวนเงินผ่าน API เป็น integer satang (`assertSatang`); decimal string ผ่าน `parseMoney` ตาม D05 ห้ามใช้ float multiplication/rounding. Parse ไม่รับ comma, exponent, sign, whitespace หรือ leading zero; UI สามารถจัดรูปแบบก่อนส่ง parser แต่ต้องไม่ปัดทศนิยมเกิน 2 หลักเงียบ ๆ. ยอด aggregate ต้องตรวจ safe integer โดยไม่ใช้เพดานของ input ไปตัดยอดรวม

`occurredOn` เป็น YYYY-MM-DD; month derive จากวันเสมอ ไม่เชื่อ client month. Calendar รองรับปี 1000–9999; previousMonth ของ 1000-01 ปฏิเสธเมื่อออกนอกช่วง. Bangkok midnight เป็นฐานวันนี้และ default date; ปี UI ค.ศ. `transactions.type=expense` รวม saving และแยกด้วย category.kind; income category=null และ incomeKind=salary/extra

Success `{ok:true,data:T}`. Error `{ok:false,error:{code,message,fields?}}`; code/status: VALIDATION/400, UNAUTHORIZED/401, FORBIDDEN/403, NOT_FOUND/404, CONFLICT/409, INTERNAL/500. ห้ามส่ง SQL, stack, JWT หรือ secrets ใน response/log. Parse/validation error แปลงที่ Route Handler ก่อนเรียก service. Unexpected failure เป็นข้อความทั่วไป

Loading/error/ready แยก union; initialized=false มี salarySatang=null ขณะที่ initialized=true และ salary=0 เป็นข้อมูลจริง. อัตราที่ไม่มีฐานหรือ denominator=0 ใช้ null (UI แสดง N/A) ห้ามแปลงเป็น 0. Empty collection ใช้ [] และยอด 0 เฉพาะเมื่อ query สำเร็จแล้ว

## Month preparation (T09)

`POST /api/months/:month/prepare` เป็น operation ชัดเจนหลังผู้ใช้เปิดเดือน ก่อน GET summary. GET/query/prefetch/export/history ห้าม initialize. POST ตรวจ Access + Origin + JSON + month + mutation key

สร้าง months marker, salary 1 รายการ (0 ได้ วันที่ 1), budgets จากเดือนก่อนปฏิทินเฉพาะ active categories หรือ 0 ถ้าไม่มีเดือนนั้น ใน D1 batch เดียว; marker สำเร็จหมายถึงชุดฐานสำเร็จทั้งหมด. ใช้ insert marker แบบไม่ IGNORE เพื่อให้ concurrent loser rollback ทั้ง batch แล้วอ่านเดือนที่ชนะ; ห้าม `INSERT OR REPLACE`/overwrite เดือนเดิม. retry ไม่คัดกลับ salary/budgets ที่ผู้ใช้แก้หรือลบ. recurring hook เพิ่มภายหลังด้วยกฎ D06/D07

## Persisted idempotency (implemented primitive)

Mutation ทุกทางใน T07+ ใช้ `Idempotency-Key` ASCII `[A-Za-z0-9_-]{16,128}`. UI สร้าง crypto.randomUUID ต่อหนึ่ง intent และเก็บ key+payload ขณะ pending/timeout; retry ใช้ key เดิม เมื่อแก้ payload ใช้ key ใหม่

Scope ของ key คือ owner คนเดียวทั้งระบบ ไม่แยก endpoint; receipt เก็บ operation ที่รวม method/resource เช่น `transaction.update:<id>`, SHA-256 ของ canonical validated payload (ordered explicit fields), success JSON และ timestamp. ไม่ hash raw JSON ที่ลำดับ property เปลี่ยนได้. `requestHash()` รับ canonical payload จาก caller; IDs สร้างก่อน batch; success response ต้องเป็นค่าที่กำหนดจาก validated write ไม่ใช่ข้อมูล DB ที่ยังไม่ได้อ่าน

`commitMutation()` ทำ read receipt แล้ว D1 batch `[INSERT receipt, ...writes]`; unique collision ทำให้ทั้ง batch rollback. เมื่อ race/error อ่าน receipt ถ้ามี operation/hash ตรงคืนผลเดิม; key เดิม payload ต่างคืน CONFLICT. ไม่มี receipt คือ operation ไม่สำเร็จและ retry ด้วย key เดิมได้. ตรวจ conflict ที่ unique ระดับ domain แยกจาก network/internal error. เก็บ receipts ถาวรในระยะแรก (ข้อมูลน้อย) ไม่มี TTL ที่จะทำให้ retry เก่าสร้างซ้ำ. ห้ามใช้ helper กับ external side effects หรือ query reads แทน writes. D1 ไม่มีธุรกรรมครอบ JS await; ห้าม pre-read แล้วคิดว่า atomic โดยไม่มี unique/check/conditional statement

## Lists, totals, invalidation (T10/T14)

GET transactions filters: month บังคับ, categoryId/type/kind optional; invalid combination คืน VALIDATION. เรียง occurredOn DESC, id DESC เพื่อให้ stable เมื่อวันตรงกัน. เริ่มโดยไม่ pagination สำหรับ single-user dataset; หากต้องเพิ่มต้องแก้ contract แยก task และรักษา totals จากทั้ง filtered set

Filtered totals คืน incomeSatang/expenseSatang/savingSatang แยกกัน ไม่รวม C ใน S. Month summary แสดง I,S,C,V แยก; V=null หากไม่มี snapshot. Unallocated = monthly salary − budgets ทุกหมวด รายได้เสริมไม่เปลี่ยนฐาน. category kind ใช้ server lookup; archive ตาม D03

Mutation success ให้ refetch selected month summary/list/budgets/income ที่เกี่ยวข้อง; หากย้าย occurredOn ข้ามเดือนให้ invalidate ทั้ง old/new month และ history ช่วงเกี่ยวข้อง. ไม่ optimistic เงินรวมก่อน server ยืนยัน. Response เก่าต้องถูกทิ้งเมื่อ URL/context เปลี่ยน (request identity/AbortController); pending/error ต้องเก็บ draft

## Access / runtime

Outer Worker guard ก่อน OpenNext image/assets routing; Next proxy ครอบทุก path รวม download/API; Route Handler และ server-page เรียก guard ซ้ำก่อนข้อมูล. JWT RS256 ใช้ issuer exact HTTPS team, audience, expiry และ required iat/sub/email; email ต้องตรง owner. ไม่เชื่อ Cf-Access-Authenticated-User-Email หรือ client-provided identity. JWKS cache ต่อ issuer ผ่าน jose

ไม่มี local bypass หรือ test secret ในแอป. Synthetic key ใช้เฉพาะ tests; production ต้องตั้ง Access policy owner และทุก hostname, workers_dev=false, preview_urls=false, assets.run_worker_first=true. Mutation ต้องใช้ requireSameOrigin และ application/json; export ใน T23 guard เช่นเดียวกับ data. Scheduled handler T26 เรียก trusted internal service โดยตรง ไม่สร้าง route สาธารณะ
