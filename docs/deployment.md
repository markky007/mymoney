# Deployment status — 1 ธันวาคม 2026 (Asia/Bangkok)

## iPhone 17 responsive release — สำเร็จ

1 ธันวาคม 2026: deployed version `62a4a817-9a6e-4949-b643-90235e42a019` ด้วย OpenNext. Rollback code target ก่อนหน้านี้ `f97cc603-f70c-4016-bad0-d59ea1cafaa4`. DB/ASSETS และ Cron เดิม; ไม่ทำ migration. Worker checks 215, browser tests 7 (รวม WebKit iPhone17), unit tests49, lint และ production build ผ่าน. Anonymous month/health HTTP302 หลัง deploy. ไม่ได้ยืนยัน authenticated production smoke รอบนี้หรือทดสอบเครื่องจริง. รายละเอียด `docs/iphone17-verification.md`.

## Monthly remaining balance and expense icons — สำเร็จ

- Deploy ตามคำสั่งผู้ใช้วันที่ 1 ธันวาคม 2026 ผ่าน `npm exec -- opennextjs-cloudflare deploy` สำเร็จทั้ง upload และ triggers.
- URL: [MyMoney](https://mymoney.tanakit-wo.workers.dev/month)
- Active version: `d402af03-45c8-47f2-96fb-4b470ce6530c`; rollback code target: `f97cc603-f70c-4016-bad0-d59ea1cafaa4`.
- ยอดงบรายจ่ายเหลือใช้เงินเดือนหักรายจ่ายและเก็บ/ลงทุนที่บันทึกจริง; เพิ่มไอคอน SVG ตามชื่อหมวดใช้จ่ายพร้อม fallback สำหรับหมวดอื่น.
- Gates: 49 tests, lint, Next/OpenNext build และ 215 compiled Worker checks ผ่าน. ปรับค่าคาดหวัง Worker test ให้ตรงสูตรใหม่. ไอคอนตรวจบน local dev ด้วยข้อมูลสมมติที่ 375/1440px แล้ว ไม่ล้นจอ.
- ไม่มี migration หรือการแก้ production data ใน release นี้; DB/ASSETS และ Cron เดิม. ไม่ได้ตรวจ authenticated production UI ในรอบนี้.

## UI redesign production release — สำเร็จ

วันที่ 1 ธันวาคม 2026 ผู้ใช้สั่ง deploy หลังปรับ UI ทุกหน้าหลักและผ่านการตรวจใน `docs/ui-redesign-verification.md`.

- URL: [MyMoney](https://mymoney.tanakit-wo.workers.dev/month)
- Deploy ด้วย `npm exec -- opennextjs-cloudflare deploy` จาก build ที่ผ่าน gates แล้ว: upload และ triggers สำเร็จ.
- Active version: `f97cc603-f70c-4016-bad0-d59ea1cafaa4`; rollback code target ก่อน release: `d26d4afc-ea8c-4481-b883-25bd937e447f`.
- ตรวจ D1 remote migrations list: ไม่มี migration ค้าง. Release นี้ไม่ apply migration ไม่เปลี่ยน schema หรือ production data เพื่อ smoke test.
- DB/ASSETS binding และ Cron `0 17 L * *` คงเดิม; ไม่เปลี่ยน Access/secrets.
- ก่อน deploy compiled Worker checks ผ่าน 215 ข้อ (51 foundation, 91 Phase 1, 53 Phase 2, 20 Phase 3). Build/typecheck/lint, 44 unit tests และ 6 browser tests ผ่านในรอบ UI verification ก่อนหน้านี้.
- Authenticated Microsoft Edge owner session: hard reload หน้าเดือนแสดง UI ใหม่ ยอดเหลือมาก่อนใช้จ่าย/เก็บลงทุน รายได้เต็มแถว และงบสองประเภทแยกส่วน โหลดข้อมูลจริงได้. ไม่บันทึก screenshot หรือยอดเงินจริงในหลักฐาน release.
- Anonymous `/month` และ `/api/health` ตอบ HTTP 302 หลัง deploy. ไม่อ้างว่า authenticated health ผ่าน: browser control timeout ระหว่างตรวจหน้าถัดไป จึงตรวจยืนยัน production รอบนี้ได้เฉพาะหน้าเดือนกับ HTTP anonymous.
- Worker upload 6,057.51 KiB / gzip 1,239.24 KiB; startup ที่ deploy รายงาน 134 ms ไม่ใช่ latency benchmark.

## Phase 3 production release — สำเร็จ

ผู้ใช้สั่งเริ่ม Phase 3 และ migrate/deploy ในแชตนี้. D08 ยืนยันตาม Spec แล้ว. วันที่ 1 ธันวาคม 2026 release T30–T33 ผ่าน local gates และ authenticated production smoke ตาม [Phase 3 verification](phase-3-verification.md).

- URL: [แนวโน้ม MyMoney](https://mymoney.tanakit-wo.workers.dev/trends)
- Secure backup ก่อน migration: `.wrangler/backups/phase3-before-migration-2026-12-01.sql` (gitignored; directory 700/file 600), ตรวจ SQL ไม่ว่างและมี application schema โดยไม่เผยแพร่เนื้อหา.
- `wrangler d1 migrations apply mymoney --remote` และ `migrations list` สำเร็จ: ไม่มี migrations ค้าง. Phase 3 เป็น read service/UI ไม่มี schema ใหม่ จึงเป็น no-op ไม่สร้าง migration เปล่า.
- D1 row preservation ก่อน/หลัง: transactions 3, months 2, snapshots 0, templates 0 เท่ากันทั้งหมด. ไม่เขียน fixture หรือ snapshot จริงระหว่าง smoke.
- `npx opennextjs-cloudflare deploy` สำเร็จทั้ง upload และ triggers. Version `d26d4afc-ea8c-4481-b883-25bd937e447f`. Known-good rollback code: `2eb5c628-78a8-4d1d-898a-489b87ca2aec` (Phase 2); schema compatible ไม่ต้องลบตารางหรือ rollback data.
- Binding DB/ASSETS และ Cron `0 17 L * *` คงเดิม. ไม่เปลี่ยน Access/secrets. Worker upload 6,048.45 KiB / gzip 1,237.48 KiB; startup ที่ deploy รายงาน 114 ms (ไม่ใช่ latency benchmark).
- Authenticated Microsoft Edge owner session: trends expense charts/tables โหลดข้อมูลจริง, portfolio/savings/growth charts โหลด, reload อีกครั้งไม่มี error; `/api/health` คืน `{"ok":true,"data":{"database":"ready"}}`. ไม่มี screenshot/ข้อมูลเงินจริงแนบ evidence.
- Reload ขณะ release ครั้งแรกพบ connection error; ปุ่ม Retry กู้คืนสำเร็จและ subsequent portfolio/reload ผ่าน. ไม่ยืนยันสาเหตุของ transient โดยไม่มี network trace.
- Anonymous `/api/trends?month=2026-12` และ `/api/health` คืน 302 ผ่าน Cloudflare Access. ไม่เปลี่ยน authentication เพื่อให้ smoke ผ่าน.
- Gates: typecheck/lint/build PASS, 42 tests, 33 D1 checks, 215 compiled Worker checks และ 5 browser tests ผ่าน. ไม่มี pending migration. T34 full release acceptance ส่วนที่เหลือและการทดสอบ physical mobile/assistive technology ยังต้องแยกตรวจ; ไม่รวม R2/T35.

## Phase 2 production release — สำเร็จ

ผู้ใช้สั่ง “migration และ deploy” หลัง Phase 2 verification ผ่านครบ. วันที่ 1 ธันวาคม 2026 deploy ผ่าน OpenNext ไป Worker `mymoney` และ D1 เดิมโดยคง Access/secrets เดิม

- URL: [MyMoney](https://mymoney.tanakit-wo.workers.dev)
- สำรอง remote D1 ก่อน migrate สำเร็จใน `.wrangler/backups/phase2-before-migration-2026-12-01.sql` (gitignored, directory 700/file 600). ตรวจ SQL ไม่ว่างและมี application schema โดยไม่เปิดเผยข้อมูลจริงในเอกสาร
- `0003_recurring-history.sql` apply สำเร็จ 10 statements; `wrangler d1 migrations list mymoney --remote` ยืนยันไม่มีค้าง
- จำนวนแถวก่อน/หลัง migration เท่ากัน: transactions 2, months 1, templates 0, snapshots 0. ตาราง versions/occurrences ใหม่มี 0 แถวตามฐานเดิมที่ไม่มี recurring ไม่ใส่ fixture ลง production
- `npx opennextjs-cloudflare deploy`: upload และ deploy triggers สำเร็จ. Version `2eb5c628-78a8-4d1d-898a-489b87ca2aec`; rollback code target ก่อน release `d5df96a9-9b5e-4321-9fab-a81161fbcbce` (คง migration/tables ใหม่ไว้)
- Cron active `0 17 L * *`: 00:00 Bangkok วันที่ 1 ทุกเดือน. ยังไม่ได้รอ remote Cron event; handler ผ่าน compiled workerd tests แล้ว
- Cloudflare Access เปิดใช้งานแล้ว ต่างจากบันทึก bootstrap ด้านล่าง; production มี secrets ทั้ง 4 ชื่อตาม config (ไม่อ่าน/พิมพ์ค่า)
- Authenticated `/api/health` ผ่าน Microsoft Edge session เจ้าของคืน `{"ok":true,"data":{"database":"ready"}}`; Settings โหลดจริงและแสดงรายการประจำ/ปุ่ม export Phase 2. ตรวจแบบอ่านเท่านั้น ไม่เปลี่ยนข้อมูลเงินจริง
- Anonymous `/api/health` และ `/api/export?format=json` คืน 302 ไป Cloudflare Access login หลัง deploy
- Local release gates และ migration preservation proof ดู [Phase 2 verification](phase-2-verification.md). T34 ยังไม่ใช่ full-product DONE เพราะ Phase 3 และ release acceptance ส่วนที่เหลือยังไม่ครบ

## บันทึก bootstrap Phase 1 (ประวัติ ณ ก่อนเปิด Access)

สถานะ: remote migrations และ Worker upload/deployment สำเร็จ แต่ **ยังไม่เปิดใช้งานผ่านเว็บ** เพราะ Cloudflare Zero Trust ยังไม่ activated. ไม่ถือเป็น T34 DONE หรือ full-product release; Phase 2/3 ยังไม่ได้ทำ

## ทรัพยากรจริงและผลตรวจ

- บัญชี Cloudflare: `3180f95a05ecbf882a4c8ca35ae20de3` (บัญชีเดียวที่ Wrangler login อยู่)
- Worker: `mymoney` — [Dashboard](https://dash.cloudflare.com/3180f95a05ecbf882a4c8ca35ae20de3/workers/services/view/mymoney/production)
- D1 ใหม่: `mymoney`, ID `a31e0efc-52b9-4e25-b340-a0c9df254690`, region APAC. [D1 dashboard](https://dash.cloudflare.com/3180f95a05ecbf882a4c8ca35ae20de3/workers/d1/databases/a31e0efc-52b9-4e25-b340-a0c9df254690/metrics)
- ใช้ฐานข้อมูลใหม่โดยเฉพาะ ไม่แก้ `app-db` เดิม. ไม่ต้อง backup ฐานใหม่ก่อน initial migration เพราะไม่มีข้อมูลเดิม; migration ครั้งต่อไปต้อง backup ก่อน
- `0000_brown_stark_industries.sql`, `0001_category-history.sql`, `0002_archive-guards.sql` apply remote สำเร็จ; migrations list ยืนยันไม่มีค้าง
- remote schema มี 8 ตาราง application ครบ; applied migration count = 3, transactions = 0, initialized months = 0. ไม่มี seed/เงินจริง/sample transactions ถูกใส่ลง production
- `npx opennextjs-cloudflare deploy` อัปโหลด code/assets สำเร็จ. Initial version `0272ddc8-09b6-459d-9739-f733f17da1c7`; หลังตั้ง bootstrap secrets active version `2a1ebce4-989b-4b12-857e-8ad83357769e` ที่ 100%, deployment `eaa5c07f-16f3-484c-8dc5-f4b079620d9b`
- ตรวจ Worker settings ผ่าน API ยืนยัน DB binding ชี้ D1 ข้างต้น และมี ASSETS binding
- ตั้ง `APP_ORIGIN` และ `ACCESS_ALLOWED_EMAIL` เป็น Worker secrets แล้ว. ไม่บันทึกค่าลับลง repository; bootstrap file ชั่วคราวใน `.wrangler/` ลบแล้ว
- remote subdomain settings ยืนยัน `enabled=false`, `previews_enabled=false`; GET URL เป้าหมาย `/api/health` คืน 404 เพราะไม่มี public route ไม่ใช่ health check สำเร็จ

## URL และ Access ที่รอ

ผู้ใช้เลือก workers.dev พร้อม Cloudflare Access. URL เป้าหมายคือ `https://mymoney.tanakit-wo.workers.dev` — **ยังเปิดไม่ได้**. `wrangler.jsonc` คง `workers_dev=false` และ `preview_urls=false` ไว้ก่อน

Wrangler OAuth ทำ deploy/D1 ได้ แต่ไม่มีสิทธิ์ Access API (403). เปิด dashboard ผ่าน session ของเจ้าของพบว่า Zero Trust ยังไม่ activated. เลือกดู Zero Trust Free แล้ว dashboard พาไปขั้น billing/checkout ที่มีข้อมูล payment/address, การยอมรับ Terms/Privacy และอนุญาตเรียกเก็บเมื่อใช้เกิน free allowance; ยังไม่ได้กรอกข้อมูลหรือกดยอมรับ/activate

เจ้าของต้องดำเนินการ activation ใน [Cloudflare Zero Trust checkout](https://dash.cloudflare.com/3180f95a05ecbf882a4c8ca35ae20de3/zero-trust/checkout/payment) ด้วยตนเอง. หน้าเดียวกันเปิดค้างใน Microsoft Edge. หากไม่ต้องการยอมรับเงื่อนไขให้หยุดที่ขั้นนี้; ไม่มีการสร้าง subscription โดย agent

หลังเจ้าของแจ้งว่า activate สำเร็จ:

1. เลือก team name และสร้าง self-hosted Access application ป้องกัน Worker `mymoney` ทุก traffic หรือ hostname ทั้งหมด `mymoney.tanakit-wo.workers.dev` ทุก path. อนุญาตเฉพาะ owner email ที่ตั้งใน `ACCESS_ALLOWED_EMAIL`; ไม่มี bypass/Everyone policy. ไม่กระทบ Worker `my-app` ที่มีอยู่
2. อ่าน team issuer URL และ application AUD จาก dashboard แล้วตั้ง `ACCESS_TEAM_DOMAIN`/`ACCESS_AUDIENCE` ด้วย Wrangler secrets. ไม่ใส่ JWT หรือ secret ลง docs/config
3. หลังยืนยัน policy ครบแล้วจึงเปลี่ยน `workers_dev=true` ใน config และ deploy; `preview_urls=false` คงเดิม. หาก dashboard workflow ต้องเปิด hostname ก่อนเพิ่ม policy ให้ใช้ช่วงที่ application guard ยัง fail closed (ไม่ตั้ง issuer/AUD จน policy สำเร็จ) และตรวจ anonymous ไม่ได้ข้อมูล
4. ทดสอบ anonymous ทุก page/API/static/image ว่าผ่าน Access login หรือถูกปฏิเสธ; login owner แล้ว `/api/health` ต้อง 200/database=ready. ตรวจ MVP first-use โดยไม่สร้างข้อมูลสมมติใน production และตรวจอีเมลอื่นถูกปฏิเสธ
5. บันทึก active version/policy/domain และหลักฐานจริงใหม่ในเอกสารนี้ก่อนถือว่าเปิดใช้งานสำเร็จ

อ้างอิง: [Cloudflare Access สำหรับ Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) ระบุว่า Zero Trust ต้องเปิดก่อน; [workers.dev routing](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) สำหรับการเปิด/ปิด hostname. ไม่เปลี่ยนแอปให้ข้าม Access เพื่อให้ deploy เปิดได้

## Gate ที่รันก่อน deploy

- `npm run typecheck`, `npm run lint`: PASS
- `npm test`: PASS 35 tests
- `npm run build:worker`: PASS Next + OpenNext; adapter ยังเตือน Node middleware experimental ตามข้อจำกัดเดิม
- `npm run test:worker`: PASS 51 foundation/settings + 91 Phase 1 checks บน compiled local Worker/D1
- `npm run test:browser`: PASS 3 Chromium tests กับ build เดียวกันที่ deploy, fixtures isolated local เท่านั้น
- `npx wrangler d1 migrations apply mymoney --remote`: PASS 3 migrations
- `npx wrangler d1 migrations list mymoney --remote`: PASS ไม่มีค้าง
- `npx opennextjs-cloudflare deploy`: PASS upload และ active deployment; ไม่มี targets เพราะยังปิด public hostname

## การ deploy ครั้งถัดไปและ recovery

ก่อน migrate DB ที่เริ่มมีข้อมูล ให้ export ด้วย `wrangler d1 export mymoney --remote --output <secure-backup-path>` และเก็บนอก git; ตรวจไฟล์ก่อน apply. ทำ additive migrations ก่อน upload app และตรวจผล schema/จำนวนแถวโดยไม่พิมพ์ข้อมูลการเงินจริงลง log

ถ้า code release เสีย ให้ใช้ `wrangler rollback <known-good-version-id>` หลังตรวจว่า compatible กับ schema. อย่า rollback schema ด้วยการลบตาราง/receipts. เนื่องจาก deployment นี้เป็น initial release จึงไม่มี production version ก่อนหน้าที่ใช้งานได้; recovery ที่ปลอดภัยคือคง public routing ปิดและแก้/deploy ใหม่

ยังไม่ deploy Cron/R2/recurring/export/snapshot/charts และไม่ติ๊ก T34 DONE จน dependencies/full-product release และ authenticated production verification ครบ
