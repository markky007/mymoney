# MyMoney

เริ่มที่ [คู่มือสั้น Local / Deploy](docs/quickstart.md)

Foundation สำหรับเว็บงบส่วนตัว: Next.js App Router / OpenNext Cloudflare / D1 / Drizzle / password session. ข้อกำหนด [Spec](Spec.md), [task tracker](task.md), [decisions](docs/decisions.md), [contracts](docs/contracts.md), [verification](docs/phase-0-verification.md)

## Local setup

ใช้ Node 22–24 (ตรวจด้วย Node 24.22.1) และ npm. ทุก direct dependency pin exact, ใช้ lockfile

```sh
npm ci
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev
```

ตั้ง `.dev.vars` เป็น `AUTH_PASSWORD`, `SESSION_SECRET` (≥32 ตัวอักษร) และ `APP_ORIGIN`. ไม่ใส่ค่า production ลงไฟล์. เปิด http://127.0.0.1:3000 แล้ว login ด้วยรหัสผ่าน. Dev ใช้ D1 local จาก Wrangler/OpenNext; tests ใช้ synthetic session/temporary D1 แยก ไม่ seed ข้อมูลลง production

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

`test:integration` ต้องเปิด localhost ให้ workerd; ใช้ DB ชั่วคราวและลบท้ายรัน. Browser harness ตรวจ anonymous denial / login redirect ด้วย Playwright request context. `test:worker` ใช้ Wrangler dry-run bundle (ไม่มี deploy) แล้วทดสอบ compiled Worker/session cookie/D1; ไม่มี bypass อยู่ใน production. Build ก่อนรันคำสั่งนี้. `preview` ใช้ OpenNext output ล่าสุด (build ก่อน) บน Workers runtime. `WRANGLER_LOG_PATH=.wrangler/logs` ใช้ย้าย logs เข้า workspace หาก environment จำกัด path ของ Wrangler

แก้ `src/db/schema.ts` แล้ว `npm run db:generate`; custom trigger migration ต้องคงไว้. ใช้ `npm run db:migrate:local` สำหรับ local เท่านั้น. `npm run cf:typegen` สร้าง types ใหม่ได้เมื่อ bindings/env จริงพร้อม; hand-written env interface ใช้ optional auth vars เพื่อ fail closed เมื่อยังไม่ตั้ง

## Production preparation

ก่อนใช้งานจริงตั้ง secrets `AUTH_PASSWORD` / `SESSION_SECRET` / `APP_ORIGIN` แล้วปิดหรือลบ Cloudflare Access application เดิมที่ครอบ hostname ของแอป. ไม่ต้องมี R2 สำหรับ scaffold นี้. ทำ backup/migration/deployment verification ตาม T34 ก่อน release

อ้างอิงการตั้งค่า [OpenNext](https://opennext.js.org/cloudflare/get-started), [custom Worker](https://opennext.js.org/cloudflare/howtos/custom-worker)
