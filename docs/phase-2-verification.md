# Phase 2 — T23–T29 verification

วันที่ 1 ธันวาคม 2026 (Asia/Bangkok). สถานะ DONE ใน local compiled Cloudflare Worker/workerd + D1. ภายหลังผู้ใช้สั่ง migration/deploy และ release production สำเร็จ ดู `docs/deployment.md`

## งานที่ส่งมอบ

| Task | ผล / ไฟล์หลัก                                                                                                                                                                                                                     |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T23  | `src/lib/server/exports.ts`, `/api/export`: JSON 10 ตารางทุกเดือน และ CSV transactions/budgets/portfolio_snapshots/categories แยกไฟล์; consistent read ด้วย D1 batch; UTF-8 BOM/CRLF/quote และป้องกันสูตรข้อความ; no-store/Access |
| T24  | `src/components/export-panel.tsx`: Settings ดาวน์โหลดไฟล์จริง, pending guard กันกดซ้ำ, error/retry และวันที่ชื่อไฟล์ Bangkok; ระบุไม่มี automatic backup                                                                          |
| T25  | `0003_recurring-history.sql`, Drizzle schema/meta, `recurring.ts`, `/api/recurring`: versions มีผลเดือนถัดไป, validation/receipts และ ledger tombstones; D06/D07 ยืนยันโดยผู้ใช้ในแชต                                             |
| T26  | `generateRecurring`, prepare route และ `workers/index.ts`: shared Cron/lazy, atomic ledger+actual, วัน 31 clamp, Cron 00:00 Bangkok ใช้ scheduledTime                                                                             |
| T27  | `recurring-panel.tsx`, entry list/panel, month summary: template form/active checkbox/date preview, badge/instance notice และยอดอนาคตที่รวมใน actual                                                                              |
| T28  | `snapshots.ts`, snapshot route, `snapshot-form.tsx`: GET null/zero ชัดเจน, concurrent upsert ต่อเดือน, shortcut จาก month ไป trends; ไม่ initialize เดือนและไม่เปลี่ยน C                                                          |
| T29  | domain/D1/compiled Worker/browser gates, fixture export และภาพมือถือ/เดสก์ท็อป                                                                                                                                                    |

## คำสั่งและผลจริง

- `npm run typecheck`: PASS
- `npm run lint`: PASS
- `npm test`: PASS, 37 tests / 6 files
- `npm run test:integration`: PASS, 33 checks; snapshot 8 ตารางเดิมก่อน/หลัง migration ตรงกัน; backfill legacy versions และ ledger ถูกต้อง; replay หลัง restart
- `npm run build:worker`: PASS, Next production + OpenNext bundle
- `npm run test:worker`: PASS, 51 foundation + 91 Phase 1 + 53 Phase 2 = 195 compiled Worker checks; `wrangler deploy --dry-run` เท่านั้น
- `npm run test:browser`: PASS, 4 tests รวม regression MVP/Access และ Phase 2
- `npm run test:browser -- tests/browser/phase2.spec.ts`: PASS, ยืนยัน screenshots ที่ scroll ด้านบนและ fixture export
- `git diff --check`: PASS

Local runtime tests ต้องเปิด localhost จึงรันนอก filesystem sandbox ที่ปิด listen; ไม่มี external app mutation หรือ real data ใน fixture

## หลักฐานและ acceptance

`tests/domain/exports.test.ts` ตรวจ comma/quotes/newline/ไทย/BOM/CRLF/formula prefix รวม whitespace. `scripts/test-d1.mjs` สร้างข้อมูล legacy ก่อน apply 0003 แล้วเทียบทุกแถวของ 8 ตารางเดิม รวมตรวจ ledger/version backfill

`scripts/test-phase2.mjs` เรียก Route Handlers ที่ compile จริงพร้อม Access JWT สมมติ: ก่อน effective month ไม่สร้าง; Cron scheduled timestamp กับ lazy สี่คำขอให้ actual เดียว; แก้ template/active/actual แล้ว retry ไม่ทับ actual; ลบ actual แล้ว ledger ยังอยู่และไม่ฟื้น; 31 ก.พ. leap year clamp; injected trigger failure หลัง insert ledger ทำให้ batch rollback แล้ว retry สำเร็จ; snapshot null/zero/concurrent/negative และไม่เปลี่ยน summary; archive ปิด generation; replay หลัง archive รวม reordered request fields; downloads ทั้ง 5 แบบไม่ผ่าน auth คืน 401; JSON รวม history/generation/settings/receipts ครบและไม่มี env/JWT

`tests/browser/phase2.spec.ts` เพิ่ม template จาก Settings, เปิดเดือนที่มีผล, แสดง badge และยอดอนาคต, บันทึก snapshot 0 และ reload, download error/retry แล้วได้ JSON จริง พร้อมตรวจชื่อไฟล์และข้อมูล ledger. ตรวจความกว้าง 390/1440 ว่าไม่มี horizontal overflow และเก็บภาพ full page (mobile fixed navigation อยู่ที่ขอบ viewport ตามธรรมชาติของ full-page capture)

- [Settings mobile](evidence/phase-2/settings-390.png), [desktop](evidence/phase-2/settings-1440.png)
- [Snapshot mobile](evidence/phase-2/snapshot-390.png), [desktop](evidence/phase-2/snapshot-1440.png)
- [JSON fixture หลัง migration](evidence/phase-2/backup-fixture.json) — synthetic data เท่านั้น ครบ 10 ตาราง

ระหว่างตรวจพบและแก้ test harness 3 จุด: ใช้ `getWorker().scheduled()` แทน method ที่ไม่มีใน Miniflare; scope error locator ให้ไม่ชน Next route announcer; fixture ที่ย้าย effective_month ต้องเปลี่ยน primary key ด้วย. ผล PASS ข้างต้นเป็นหลังแก้ทั้งหมด

## Migration / rollout / ข้อจำกัด

Apply migration 0003 ก่อน deploy โค้ด Phase 2. Migration เพิ่มตาราง/indices/triggers และ backfill โดยไม่เปลี่ยน 8 ตารางเดิม; รองรับ application rollback ไป Phase 1 โดยคงตารางใหม่ไว้ ห้ามลบ ledger/history หากจะกลับมา Phase 2. ไม่มี import/restore หรือ destructive down migration

Cron กำหนด `0 17 L * *` (UTC วันสุดท้ายเดือน = Bangkok วันที่ 1 เวลา 00:00); [Cloudflare Cron docs](https://developers.cloudflare.com/workers/configuration/cron-triggers/) รองรับ L และ UTC; [D1 batch docs](https://developers.cloudflare.com/d1/worker-api/d1-database/) ระบุ statements อยู่ใน transaction เดียว. ทดสอบ scheduled handler จริงใน workerd โดยไม่ใช้ browser JWT; ยังไม่ได้รอ remote Cron event หรือ activate production schedule

หลัง local gate ผู้ใช้สั่ง release: migrate remote D1 0003 และ deploy Phase 2 สำเร็จ พร้อม authenticated health/Settings smoke test ดู `docs/deployment.md`. OpenNext ยังเตือน Node middleware experimental จึงคง outer Worker JWT guard ไว้. Browser ตรวจ Chromium แบบจำลองมือถือ/เดสก์ท็อป ไม่ใช่ physical iOS/Android. ไม่มี charts/history aggregation, savings rate หรือ automatic backup ใน Phase 2

งานถัดไป: Phase 3 T30–T33; D08 savings rate และ D10 charts ยัง OPEN ตาม decision log
