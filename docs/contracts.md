# Shared contracts — Phase 0 / Phase 1

สถานะ: T07–T29 implemented ใน local Workers runtime; endpoints ใช้งานกับ D1 จริงและผ่าน Access. History/charts ยังเป็นงาน Phase 3. หลักฐานใน `docs/verification.md` และ `docs/phase-2-verification.md`

## Boundaries / ownership

- `src/app/`: App Router pages และ `api/` Route Handlers; UI ห้าม import DB/server services
- `src/lib/domain/`: money, Bangkok calendar, discriminated shared types/validation ใช้ร่วม server/UI
- `src/lib/server/`: Access, same-origin guard, D1 services และ mutation replay
- `src/db/`: Drizzle schema/connection; `drizzle/`: generated SQL + custom triggers (ต้องคงทั้งสอง)
- `workers/`: outer Access guard; scheduled handler ใช้ shared prepare/generation service ตาม D06/D07
- `tests/domain/`, `tests/integration/`, `tests/browser/`: focused tests; `tests/fixtures/` สมมติแยกจาก app startup
- `src/components/{ui,budget,transactions,trends}/`: path ที่จองไว้ตามแผน ยังไม่สร้าง components ก่อน T11

## Values and errors

HTTP JSON field ใช้ camelCase; DB snake_case. จำนวนเงินผ่าน API เป็น integer satang (`assertSatang`); decimal string ผ่าน `parseMoney` ตาม D05 ห้ามใช้ float multiplication/rounding. Parse ไม่รับ comma, exponent, sign, whitespace หรือ leading zero; UI สามารถจัดรูปแบบก่อนส่ง parser แต่ต้องไม่ปัดทศนิยมเกิน 2 หลักเงียบ ๆ. ยอด aggregate ต้องตรวจ safe integer โดยไม่ใช้เพดานของ input ไปตัดยอดรวม

`occurredOn` เป็น YYYY-MM-DD; month derive จากวันเสมอ ไม่เชื่อ client month. Calendar รองรับปี 1000–9999; previousMonth ของ 1000-01 ปฏิเสธเมื่อออกนอกช่วง. Bangkok midnight เป็นฐานวันนี้และ default date; ปี UI ค.ศ. `transactions.type=expense` รวม saving และแยกด้วย category.kind; income category=null และ incomeKind=salary/extra

Success `{ok:true,data:T}`. Error `{ok:false,error:{code,message,fields?}}`; code/status: VALIDATION/400, UNAUTHORIZED/401, FORBIDDEN/403, NOT_FOUND/404, CONFLICT/409, INTERNAL/500. ห้ามส่ง SQL, stack, JWT หรือ secrets ใน response/log. Parse/validation error แปลงที่ Route Handler ก่อนเรียก service. Unexpected failure เป็นข้อความทั่วไป

Loading/error/ready แยก union; initialized=false มี salarySatang=null ขณะที่ initialized=true และ salary=0 เป็นข้อมูลจริง. อัตราที่ไม่มีฐานหรือ denominator=0 ใช้ null (UI แสดง N/A) ห้ามแปลงเป็น 0. Empty collection ใช้ [] และยอด 0 เฉพาะเมื่อ query สำเร็จแล้ว

## Month preparation (T09)

`POST /api/months/:month/prepare` เป็น operation ชัดเจนหลังผู้ใช้เปิดเดือน ก่อน GET summary. GET/query/prefetch/export/history ห้าม initialize. POST ตรวจ Access + Origin + JSON + month + mutation key

สร้าง months marker, salary 1 รายการ (0 ได้ วันที่ 1), budgets จากเดือนก่อนปฏิทินเฉพาะ active categories หรือ 0 ถ้าไม่มีเดือนนั้น ใน D1 batch เดียว; marker สำเร็จหมายถึงชุดฐานสำเร็จทั้งหมด. ใช้ insert marker แบบไม่ IGNORE เพื่อให้ concurrent loser rollback ทั้ง batch แล้วอ่านเดือนที่ชนะ; ห้าม `INSERT OR REPLACE`/overwrite เดือนเดิม. retry ไม่คัดกลับ salary/budgets ที่ผู้ใช้แก้หรือลบ. หลัง prepare สำเร็จเรียก recurring generation ทุกครั้ง รวม replay เพื่อซ่อมกรณีเตรียมฐานสำเร็จแต่ generation ล้มเหลว

## Persisted idempotency (implemented primitive)

Mutation ทุกทางใน T07+ ใช้ `Idempotency-Key` ASCII `[A-Za-z0-9_-]{16,128}`. UI สร้าง crypto.randomUUID ต่อหนึ่ง intent และเก็บ key+payload ขณะ pending/timeout; retry ใช้ key เดิม เมื่อแก้ payload ใช้ key ใหม่

Scope ของ key คือ owner คนเดียวทั้งระบบ ไม่แยก endpoint; receipt เก็บ operation ที่รวม method/resource เช่น `transaction.update:<id>`, SHA-256 ของ canonical validated payload (ordered explicit fields), success JSON และ timestamp. ไม่ hash raw JSON ที่ลำดับ property เปลี่ยนได้. `requestHash()` รับ canonical payload จาก caller; IDs สร้างก่อน batch; success response ต้องเป็นค่าที่กำหนดจาก validated write ไม่ใช่ข้อมูล DB ที่ยังไม่ได้อ่าน

`commitMutation()` ทำ read receipt แล้ว D1 batch `[INSERT receipt, ...writes]`; unique collision ทำให้ทั้ง batch rollback. เมื่อ race/error อ่าน receipt ถ้ามี operation/hash ตรงคืนผลเดิม; key เดิม payload ต่างคืน CONFLICT. ไม่มี receipt คือ operation ไม่สำเร็จและ retry ด้วย key เดิมได้. ตรวจ conflict ที่ unique ระดับ domain แยกจาก network/internal error. เก็บ receipts ถาวรในระยะแรก (ข้อมูลน้อย) ไม่มี TTL ที่จะทำให้ retry เก่าสร้างซ้ำ. ห้ามใช้ helper กับ external side effects หรือ query reads แทน writes. D1 ไม่มีธุรกรรมครอบ JS await; ห้าม pre-read แล้วคิดว่า atomic โดยไม่มี unique/check/conditional statement

## Lists, totals, invalidation (T10/T14)

GET transactions filters: month บังคับ, categoryId/type/kind optional; invalid combination คืน VALIDATION. เรียง occurredOn DESC, id DESC เพื่อให้ stable เมื่อวันตรงกัน. เริ่มโดยไม่ pagination สำหรับ single-user dataset; หากต้องเพิ่มต้องแก้ contract แยก task และรักษา totals จากทั้ง filtered set

Filtered totals คืน incomeSatang/expenseSatang/savingSatang แยกกัน ไม่รวม C ใน S. Month summary แสดง I,S,C,V แยก; V=null หากไม่มี snapshot. Unallocated = monthly salary − budgets ทุกหมวด รายได้เสริมไม่เปลี่ยนฐาน. category kind ใช้ server lookup; archive ตาม D03

Mutation success ให้ refetch selected month summary/list/budgets/income ที่เกี่ยวข้อง; หากย้าย occurredOn ข้ามเดือนให้ invalidate ทั้ง old/new month และ history ช่วงเกี่ยวข้อง. ไม่ optimistic เงินรวมก่อน server ยืนยัน. Response เก่าต้องถูกทิ้งเมื่อ URL/context เปลี่ยน (request identity/AbortController); pending/error ต้องเก็บ draft

## Auth / runtime

Outer Worker guard ก่อน OpenNext image/assets routing; Next proxy ครอบทุก path รวม download/API; Route Handler และ server-page เรียก guard ซ้ำก่อนข้อมูล. Session เป็น JWT HS256 ใน cookie `mymoney_session` เซ็นด้วย `SESSION_SECRET` subject คงที่ `owner` อายุ 180 วัน. รหัสผ่านตรวจจาก `AUTH_PASSWORD` แบบ timing-safe ตอน `POST /api/auth/login`. Public paths: `/login`, `/api/auth/login`, `/api/auth/logout`, `/_next/static/*`. HTML ที่ไม่ login → 302 `/login`; API → 401

ไม่มี local bypass หรือ test secret ในแอป. Synthetic session ใช้เฉพาะ tests; production ตั้ง `AUTH_PASSWORD`/`SESSION_SECRET`/`APP_ORIGIN` และปิด Cloudflare Access application เดิม. Mutation ต้องใช้ requireSameOrigin และ application/json; export guard เช่นเดียวกับ data. Scheduled handler เรียก trusted internal service โดยตรง ไม่สร้าง route สาธารณะ

## Phase 1 endpoint mapping (implemented)

| Endpoint                     | Method / payload                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/api/settings`              | GET → defaultSalarySatang/currency/timezone; PUT `{defaultSalarySatang}` ในหน่วย integer satang, 0 ได้; ไม่รับการเปลี่ยน currency/timezone; DB ว่างอ่าน default=0 โดยไม่สร้าง setting |
| `/api/categories`            | GET รวม archived + referenced flag; POST `{name,kind}` ชื่อ trim 1–100 code points                                                                                                    |
| `/api/categories/:id`        | PUT `{name,kind}`; PATCH `{action:"archive"}`; DELETE `{}` เฉพาะไม่มี budget/transaction/template reference                                                                           |
| `/api/categories/reorder`    | PUT `{ids:string[]}` ต้องเป็น permutation ของทุกหมวด; persisted replay อ่าน receipt ก่อนตรวจ collection ปัจจุบัน                                                                      |
| `/api/months/:month/prepare` | POST `{}` → `{month,initialized:true}`; marker/salary/budgets atomic ไม่มี recurring ใน Phase 1                                                                                       |
| `/api/months/:month`         | GET → Summary ใน domain/models.ts; read อย่างเดียว ไม่ prepare                                                                                                                        |
| `/api/months/:month/budgets` | PUT `{rows:[{categoryId,amountSatang}]}`; เขียนแถวที่ส่งพร้อมกันใน batch ไม่ลบแถวที่ไม่ได้ส่ง; ไม่รับหมวดซ้ำ; archived รับเฉพาะ budget ที่มีอยู่เดิม                                  |
| `/api/months/:month/salary`  | PUT `{amountSatang}`; แก้ salary เดิมของเดือนที่ initialized, 0 ได้                                                                                                                   |
| `/api/transactions`          | GET `month,type?,kind?,categoryId?`; POST TransactionInput ที่ไม่ใช่ salary; server lookup category kind                                                                              |
| `/api/transactions/:id`      | PUT TransactionInput ที่ไม่ใช่ salary; DELETE `{}`; คืน month/previousMonth สำหรับ create/update                                                                                      |
| `/api/setup`                 | GET → `{available}` (ยังไม่มีเดือน); POST `{month,defaultSalarySatang,categories:[{name,kind}]}` → `{month}`; setup ทั้งชุด atomic และ replay ได้                                     |

ทุก mutation ใช้ Access + Origin/JSON + Idempotency-Key ตาม contract ข้างต้น รวม DELETE ที่ส่ง `{}`. Scope operation รวม resource ID; create ID derive จาก key ที่ validate แล้วจึง replay response ได้โดยไม่ต้องสร้าง ID ใหม่. Caller ถือ key ต่อ intent; success แล้ว refetch, error/timeout ใช้ key เดิมกับ payload เดิม

Cross-month entry: UI ยืนยันก่อน แล้ว POST prepare ของ destination อย่างชัดเจนก่อน save. Entry API เองไม่ initialize เดือนที่ไม่มี marker และคืน CONFLICT ให้เปิดเดือนก่อน. หลังกดบันทึก refetch context ที่แสดง; ไม่มี cached summary ของ source/destination ที่ต้อง patch ยอดเอง. GET trend/history ต่อไปต้องไม่เรียก prepare

## Phase 2 operations (T23–T29)

ทุก Route ผ่าน Access; writes ใช้ same-origin JSON + Idempotency-Key เช่นเดิม

| Method / path                        | Request / result                                                                          |
| ------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------- | ----------- | --------------------------------------------------------------------------------- |
| GET `/api/export?format=json`        | attachment JSON: schema_version=1, exported_at, timezone, money_unit, tables ครบ 10 ตาราง |
| GET `/api/export?format=transactions | budgets                                                                                   | portfolio_snapshots | categories` | attachment CSV ทีละตาราง, UTF-8 BOM, CRLF, quoted cells, formula-neutralized text |
| GET `/api/recurring`                 | template ล่าสุดและ effective_month; snake_case ตรง schema                                 |
| POST `/api/recurring`                | categoryId, amountSatang (>0), dayOfMonth (1–31), note, active → id/effectiveMonth        |
| PUT `/api/recurring/:id`             | fields เหมือน POST; upsert version มีผลเดือนถัดไป Bangkok                                 |
| GET `/api/months/:month/snapshot`    | `{month,valueSatang,note}` หรือ null เมื่อไม่มี                                           |
| PUT `/api/months/:month/snapshot`    | valueSatang (0 ได้), note → saved value; ไม่ initialize งบหรือ salary                     |

Export เป็น raw download (ไม่ห่อ ApiResult); error เป็น JSON พร้อม HTTP status; private,no-store และ nosniff. ชื่อ `mymoney-backup-YYYY-MM-DD.json` / `mymoney-TABLE-YYYY-MM-DD.csv` วันที่ Bangkok; settings และ recurring รวมใน JSON เท่านั้น ไม่มี automatic backup/import/restore

`recurring_versions` เก็บค่าที่มีผลเริ่มเดือน โดย unique(template_id,effective_month). `recurring_occurrences` unique(template_id,month), transaction_id + generation_token ไม่มี FK ไป actual เพื่อคง tombstone หลังลบ. Legacy backfill ใช้ effective 1000-01 และ ledger ของ actual เดิม. Generation ใช้เวอร์ชันล่าสุด <= month, active และ category ไม่ archived; clamp วันด้วย calendar helper. Ledger + actual อยู่ใน batch เดียว; attempt ที่ insert ledger ไม่ได้ไม่สร้าง actual. Archive ปิด versions ตาม D03. แก้ template/toggle ไม่เปลี่ยน actual ที่มีแล้ว

Month summary เพิ่ม futureRecurringCount/futureRecurringSatang (เทียบวันนี้ Bangkok) ซึ่งรวมใน S/C แล้ว; Entry เพิ่ม recurringTemplateId สำหรับ badge/notice. หากย้าย actual ข้ามเดือนหรือเปลี่ยนเป็น income จะตัด linkage แต่คง tombstone เดือนต้นทาง

Scheduled handler ใช้ scheduledTime → Bangkok month, shared prepare + generate, Cron `0 17 L * *` ไม่มี public scheduled route และไม่ใช้ browser JWT. ต้อง apply migration 0003 ก่อนปล่อย application Phase 2; rollback โค้ดได้โดยเก็บตาราง history ไว้

## Phase 3 history read contract

`GET /api/trends?month=YYYY-MM[&year=YYYY][&categoryId=ID]` returns `{months,categoryId}` in the standard guarded, private/no-store envelope. Without year, 12 calendar months end at month; with year, January–December of that year. Invalid month/year/category returns VALIDATION. Reads never prepare months or generate recurring actuals.

Each row has month, initialized, incomeSatang (I), expenseSatang (S), savingSatang (C), valueSatang (V), selected budgetSatang/actualSatang, remainingSatang, remainingRate, savingsRate, mom, growth, adjustedGrowth, futureRecurringSatang. Money is integer satang; rates are fractional numbers (0.2 = 20%). Missing history and missing snapshots are null; initialized months with no actuals are 0. Baselines use the immediate previous calendar month, including outside the requested range. Missing/zero denominator yields null. Snapshot-only months do not invent income or savings. Category selection affects only budget/actual/remaining; S/C/I/V keep their global definitions. All charts expose a semantic data table and formulas. Snapshot saves refresh history without clearing the form draft on failure.
