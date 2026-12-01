# MyMoney

เริ่มที่ [คู่มือสั้น Local / Deploy](docs/quickstart.md)

Foundation สำหรับเว็บงบส่วนตัว: Next.js App Router / OpenNext Cloudflare / D1 / Drizzle / Access. Phase 0 ยังไม่มีหน้าจอจัดงบหรือ CRUD. ข้อกำหนด [Spec](Spec.md), [task tracker](task.md), [decisions](docs/decisions.md), [contracts](docs/contracts.md), [verification](docs/phase-0-verification.md)

## Local setup

ใช้ Node 22–24 (ตรวจด้วย Node 24.22.1) และ npm. ทุก direct dependency pin exact, ใช้ lockfile

```sh
npm ci
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev:local
```

ตั้ง .dev.vars เป็น team domain, application audience, owner email และ APP_ORIGIN ของ environment. ไม่ใส่ token ลงไฟล์. ใช้ `npm run dev:local` เพื่อเข้า loopback ใน development ได้โดยไม่ login; ใช้ `npm run dev` เพื่อบังคับ Access. Production และคำขอผ่าน Tunnel ยังต้องมี Access JWT ที่ลงนามถูกต้อง. Dev ใช้ D1 local จาก Wrangler/OpenNext; tests ใช้ synthetic identities/temporary D1 แยก ไม่ seed ข้อมูลลง production

```sh
npm run typecheck
npm run lint
npm test
npm run test:integration
npm run test:browser
npm run build:worker
npm run test:worker
npm run preview
```

`test:integration` ต้องเปิด localhost ให้ workerd; ใช้ DB ชั่วคราวและลบท้ายรัน. Browser harness ตอน Phase 0 ตรวจ anonymous denial ด้วย Playwright request context; ยังไม่ใช่ visual/UX verification. `test:worker` ใช้ Wrangler dry-run bundle (ไม่มี deploy) แล้วทดสอบ compiled Worker/JWT/D1 ด้วย synthetic JWKS ที่ outbound service ของ test runtime; ไม่มี key หรือ bypass อยู่ใน production. Build ก่อนรันคำสั่งนี้. `preview` ใช้ OpenNext output ล่าสุด (build ก่อน) บน Workers runtime. `WRANGLER_LOG_PATH=.wrangler/logs` ใช้ย้าย logs เข้า workspace หาก environment จำกัด path ของ Wrangler

แก้ `src/db/schema.ts` แล้ว `npm run db:generate`; custom trigger migration ต้องคงไว้. ใช้ `npm run db:migrate:local` สำหรับ local เท่านั้น. `npm run cf:typegen` สร้าง types ใหม่ได้เมื่อ bindings/env จริงพร้อม; hand-written env interface ตอนนี้ใช้ optional Access vars เพื่อ fail closed เมื่อยังไม่ตั้ง

## Production preparation

ไม่มีการสร้าง D1 จริงหรือ deploy ใน Phase 0. `database_id` ทั้งศูนย์เป็น local placeholder ต้องแทนด้วย ID จริงใน release task. ก่อนใช้งานจริงตั้ง secrets ACCESS_TEAM_DOMAIN/ACCESS_AUDIENCE/ACCESS_ALLOWED_EMAIL/APP_ORIGIN, custom domain และ Access allow policy สำหรับ owner เท่านั้น. ห้ามเปิด workers.dev/preview hostname ที่ไม่มี policy. ไม่ต้องมี R2 สำหรับ scaffold นี้. ทำ backup/migration/deployment verification ตาม T34 ก่อน release

อ้างอิงการตั้งค่า [OpenNext](https://opennext.js.org/cloudflare/get-started), [custom Worker](https://opennext.js.org/cloudflare/howtos/custom-worker), [Cloudflare JWT validation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)
