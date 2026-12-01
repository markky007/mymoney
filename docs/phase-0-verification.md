# Phase 0 verification / handoff

ตรวจเมื่อ 1 ธันวาคม 2026 (Asia/Bangkok); environment macOS, Node 24.22.1, npm 11.19.1. T01–T06 ส่งมอบ foundation; ไม่มี business CRUD/UI, deployment หรือ provisioning. Repository เริ่มจากเอกสาร 4 ไฟล์และไม่มี .git จึงไม่มี commit/diff baseline; ไม่ได้สร้าง Git repository เพิ่ม

## Acceptance evidence

| คำสั่ง / การตรวจ                        | ผลจริง                                                                                                                                                                                                                                                                            |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci --no-fund`                      | PASS; clean install 665 packages จาก lockfile ไม่มี peer conflict; มี dependency warnings ตามด้านล่าง                                                                                                                                                                             |
| `npm run typecheck`                     | PASS                                                                                                                                                                                                                                                                              |
| `npm run lint`                          | PASS; 0 errors / 0 warnings                                                                                                                                                                                                                                                       |
| `npm test`                              | PASS 4 files / 32 tests: exact satang/range, leap/date/Bangkok boundary, shared validation, JWT signature/issuer/audience/expiry/owner                                                                                                                                            |
| `npm run test:integration`              | PASS 31 D1 checks บน workerd: migrations, FK/check/unique, salary=0, manual multiple entries, saving mapping, concurrent replay/conflict, atomic rollback, replay หลัง restart runtime ใช้ persisted DB เดิม                                                                      |
| `npm run db:migrate:local`              | PASS 2 migrations ผ่าน Wrangler กับ DB ว่าง; category kind trigger ทำงาน                                                                                                                                                                                                          |
| `npm run test:browser`                  | PASS 1 Playwright request-flow test (5 routes) กับ Next dev; anonymous 401 รวม page/data/static/export/image                                                                                                                                                                      |
| `npm run build:worker`                  | PASS Next production build + OpenNext Worker output; proxy เป็น experimental ตาม adapter warning                                                                                                                                                                                  |
| `npm run test:worker`                   | PASS 17 compiled Worker checks; synthetic RS256/JWKS ผ่าน outbound mock ใน test runtime เท่านั้น; valid identity เปิด SSR และ health query D1 ได้; forged/expired/wrong issuer/audience/email เป็น 401; anonymous page/data/static/image/download และ alternate hostname เป็น 401 |
| `npm run preview` + local HTTP requests | PASS Workers preview Ready ที่ 127.0.0.1:8787; `/`, `/api/health`, image และ export คืน 401 เมื่อไม่มี JWT; ปิด server หลังตรวจ                                                                                                                                                   |

Integration/browser/Worker checks ต้องเปิด localhost ให้ workerd/Next. Sandbox ปฏิเสธ listen ในรอบแรก จึงรันด้วยสิทธิ์ local runtime; ไม่ใช่ผลทดสอบล้มเหลวของ constraint/JWT. ใช้ WRANGLER_LOG_PATH=.wrangler/logs เพื่อไม่เขียน log นอก workspace. Browser test ใช้ APIRequestContext ยังไม่ได้เปิด/render browser จริงหรือทำ visual QA ซึ่งอยู่ T22/T33

## Deliverables by task

| Task | สถานะ / ไฟล์หลัก / พฤติกรรม                                                                                                                                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T01  | DONE — docs/decisions.md; D01–D05 ผู้ใช้ยืนยัน, D10 state เลือกแล้ว; D06–D09 และ charts คง OPEN พร้อม owner/dependent tasks                                                                                                    |
| T02  | DONE — package.json/lockfile, Next/OpenNext/Wrangler/TS/ESLint configs, src/app, README; exact compatible stack, local state strategy, build/preview และ D1 binding smoke                                                      |
| T03  | DONE — docs/contracts.md, src/lib/domain/contracts.ts, src/lib/server/mutations.ts, test harness/configs/fixtures; Route Handlers, error/null/load state, explicit month preparation, persisted idempotency contract/primitive |
| T04  | DONE — src/lib/domain/money.ts, calendar.ts และ boundary tests; D05 ตามที่ยืนยัน                                                                                                                                               |
| T05  | DONE — src/db/schema.ts, src/db/index.ts, drizzle/; 6 Spec tables + months/receipts, constraints/indexes/FKs/trigger ผ่าน D1 จริงในเครื่อง                                                                                     |
| T06  | DONE (local runtime) — workers/index.ts, src/proxy.ts, src/lib/server/access.ts/guard.ts, health route; fail closed, JWKS verification + owner policy, no bypass; production configuration รอ T34                              |

## Constraints / follow-up

- OpenNext 1.20.19 เตือน Node proxy บน workerd เป็น experimental. ใช้ outer Worker guard ก่อน OpenNext แยกจาก proxy และ smoke ทั้งเส้นทางแล้ว. ต้องทดสอบอีกครั้งบน staging จริงตอน T34
- `npm audit` รายงาน 7 findings: 3 high ใน adapter/rclone.js/adm-zip chain (CLI archive tooling), 4 moderate ใน drizzle-kit/esbuild-kit/esbuild chain (dev tooling). ไม่ใช้คำสั่ง audit fix --force เพราะเสนอ downgrade ที่เปลี่ยน adapter/schema tooling. ไม่มีการรับ ZIP/upload/rclone backup ในแอป Phase 0; ทบทวน patched tooling ก่อน release/การใช้งาน tooling กับข้อมูลภายนอก. ไม่มีการอ้างว่า audit ผ่าน
- ESLint 9.39.5 ขึ้นคำเตือนหมด support แต่เป็น major ที่ peer ของ Next plugins ชุดนี้รองรับ. TS7 ถูก typescript-eslint ปฏิเสธ จึงใช้ TS6.0.3; ติดตาม Next plugin compatibility ก่อนอัป major
- Miniflare 5 ที่ตรง Wrangler เป็น beta; test harness ใช้ exported convertV4MiniflareOptions เพื่อแปลง config แบบเดิม. ไม่มี dependency นี้ใน application runtime
- database_id เป็น placeholder; ยังไม่มี custom hostname, production Access policy/secrets หรือ D1 จริง. workers.dev และ preview URLs ปิดใน config แต่ยังไม่ได้พิสูจน์ policy จริงบน Cloudflare account. ไม่มี deploy
- D03 archive service/template handling ทำ T08/T25; month preparation ทำ T09; mutation helper เป็น primitive ไม่ใช่ CRUD endpoints. D07 deleted-recurring ledger ยังไม่สร้าง เพราะยัง OPEN
- ไม่มี secrets/เงินจริงใน fixtures. UI มีเพียง foundation placeholder ที่ต้องผ่าน Access; D01 tokens/UI จะเริ่ม T11

พร้อมทำต่อ: T07 settings service และ T08 categories (T04–T06 ผ่านแล้ว), T11 tokens (T02/D01 ผ่านแล้ว). ให้เริ่ม T09 หลัง T07/T08 แล้วทำ T10 ต่อ dependency; หยุด Phase 0 ตามคำขอครั้งนี้

## Debug ledger ที่ส่งผลต่อ foundation

| หลักฐาน / การปรับ                                                   | ผล                                                                                                       |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| typecheck หา D1 types ไม่พบ                                         | ใช้ explicit @cloudflare/workers-types imports; typecheck ผ่าน                                           |
| TS7 ถูก typescript-eslint ปฏิเสธ และ ESLint10 ไม่ตรง plugin peer    | pin TS6 + ESLint9; clean install/typecheck/lint ผ่าน                                                     |
| Drizzle สร้าง parameter `?` ใน CHECK เมื่อ interpolate number       | ใช้ sql.raw กับ MAX_SATANG constant ที่กำหนดในโค้ด; regenerate migration ก่อนใช้ DB; D1 constraints ผ่าน |
| OpenNext ปฏิเสธ assets.html_handling default เมื่อ run_worker_first | ใช้ none ตาม adapter checker; build ผ่าน                                                                 |
| Trace generated Worker พบ image routing ก่อน Next proxy             | ครอบทุก fetch ที่ custom Worker; image/static/download/alternate host anonymous checks ผ่าน              |
| Miniflare5 ปฏิเสธ options รูปแบบ4                                   | ใช้ exported converter; compiled Worker ทั้ง 17 checks ผ่าน                                              |
