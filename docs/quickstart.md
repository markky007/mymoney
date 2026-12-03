# คู่มือสั้น: Local และ Deploy

## รันในเครื่อง

ใช้ Node 22–24 และ npm แล้วรันจากโฟลเดอร์โปรเจกต์:

```sh
npm ci
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev
```

เปิด http://127.0.0.1:3000 — กรอกรหัสผ่านจาก `.dev.vars` (`AUTH_PASSWORD`) ครั้งเดียว แล้ว session จะจำประมาณ 180 วัน. ใช้ฐานข้อมูล D1 local. ครั้งแรกเลือกเงินเดือนและหมวดเอง แล้วตั้งงบหรือเริ่มบันทึกรายการได้

ตั้ง `.dev.vars` ให้มีอย่างน้อย:

- `AUTH_PASSWORD` — รหัสผ่านคนเดียว
- `SESSION_SECRET` — สตริงสุ่มอย่างน้อย 32 ตัวอักษร
- `APP_ORIGIN` — เช่น `http://127.0.0.1:3000`

ทดสอบ foundation ทั้งเส้นทางด้วยข้อมูลและ session สมมติได้:

```sh
npm test
npm run test:integration
npm run build:worker
npm run test:worker
```

ตรวจ MVP ใน Chromium ด้วยข้อมูลสมมติ (ต้อง build/bundle ก่อน):

```sh
npx playwright install chromium
npm run build:worker
npm run test:worker
npm run test:browser
```

Browser tests ใช้ compiled Worker/D1 แยกในเครื่องที่ 127.0.0.1:3100 พร้อม test-only proxy/session cookie; ไม่มี bypass ในแอปจริง และไม่เขียน fixtures ลง D1 dev/production. ภาพและข้อจำกัดดู [Phase 1 verification](verification.md)

ทดสอบ runtime ใกล้ production: `npm run build:worker` แล้ว `npm run preview` เปิด http://127.0.0.1:8787 (login ด้วยรหัสผ่านจาก bindings/` .dev.vars`)

## Deploy ไป Cloudflare (ทำเมื่อพร้อม)

สถานะจริงล่าสุดดู [deployment status](deployment.md). ขั้นตอนด้านล่างเก็บเป็นคู่มือทั่วไป ไม่ต้องสร้างฐานข้อมูลซ้ำ

1. Login และสร้าง D1:

```sh
npx wrangler login
npx wrangler d1 create mymoney
```

2. นำ database_id ที่ได้ไปแทนค่าศูนย์ใน `wrangler.jsonc` หากยังเป็น placeholder
3. ตั้ง secrets (คำสั่งจะถามค่าทีละตัว):

```sh
npx wrangler secret put AUTH_PASSWORD
npx wrangler secret put SESSION_SECRET
npx wrangler secret put APP_ORIGIN
```

`APP_ORIGIN` ใช้ URL จริง เช่น `https://mymoney.tanakit-wo.workers.dev` ไม่ใช้ localhost. ลบ secrets เก่า `ACCESS_TEAM_DOMAIN` / `ACCESS_AUDIENCE` / `ACCESS_ALLOWED_EMAIL` หากยังมี

4. ตรวจและ deploy (หาก DB มีข้อมูลแล้วให้ backup ก่อน migrate):

```sh
npm run typecheck
npm run lint
npm test
npm run build:worker
npm run test:worker
npx wrangler d1 migrations apply mymoney --remote
npx opennextjs-cloudflare deploy
```

5. ปิดหรือลบ Cloudflare Access / Zero Trust application ที่ครอบ hostname ของแอป เพื่อไม่ให้ซ้อน login ชั้น Access
6. เปิด URL ของแอป → หน้า `/login` → กรอกรหัสผ่าน → ตรวจ `/api/health` ต้องได้ `database: ready`. คำขอที่ไม่ login ต้องถูก redirect หรือ 401

อ้างอิง: [OpenNext setup/deploy](https://opennext.js.org/cloudflare/get-started)
