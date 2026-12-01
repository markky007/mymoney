# คู่มือสั้น: Local และ Deploy

## รันในเครื่อง

ใช้ Node 22–24 และ npm แล้วรันจากโฟลเดอร์โปรเจกต์:

```sh
npm ci
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev:local
```

เปิด http://127.0.0.1:3000 — โหมด `dev:local` เข้าใช้งานได้ทันทีเฉพาะ loopback ใน development; ใช้ฐานข้อมูล D1 local. คำขอผ่าน Tunnel ยังต้องผ่าน Access. ครั้งแรกเลือกเงินเดือนและหมวดเอง แล้วตั้งงบหรือเริ่มบันทึกรายการได้

**โหมด Access:** ใช้ `npm run dev` เพื่อบังคับ Cloudflare Access แม้ในเครื่อง. ถ้าต้องการเปิดผ่าน browser ให้สร้าง Cloudflare Tunnel แบบมี hostname ของตัวเองชี้ไป `http://127.0.0.1:3000` แล้วสร้าง Access application ครอบ hostname นั้นโดย allow เฉพาะอีเมลคุณ. ตั้ง `.dev.vars` ให้ ACCESS_TEAM_DOMAIN เป็น team URL, ACCESS_AUDIENCE เป็น AUD ของ application, ACCESS_ALLOWED_EMAIL เป็นอีเมลคุณ และ APP_ORIGIN เป็น HTTPS URL ของ tunnel จากนั้น restart dev และเข้า URL ของ tunnel เพื่อ login (Tunnel นี้เปิดทางเข้ามายังเครื่องคุณผ่าน Access)

หากยังไม่ตั้ง Cloudflare ทดสอบ foundation ทั้งเส้นทางด้วยข้อมูลและ JWT สมมติได้:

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

Browser tests ใช้ compiled Worker/D1 แยกในเครื่องที่ 127.0.0.1:3100 พร้อม test-only proxy/JWT; ไม่มี bypass ในแอปจริง และไม่เขียน fixtures ลง D1 dev/production. ภาพและข้อจำกัดดู [Phase 1 verification](verification.md)

ทดสอบ runtime ใกล้ production: `npm run build:worker` แล้ว `npm run preview` เปิด http://127.0.0.1:8787 (ยังต้องมี Access JWT เช่นกัน)

## Deploy ไป Cloudflare (ทำเมื่อพร้อม)

สถานะจริงล่าสุด: Phase 2 migrate/deploy Worker พร้อม Cron แล้ว เปิด workers.dev ผ่าน Cloudflare Access และตรวจ authenticated health สำเร็จ — ดู [deployment status](deployment.md). ขั้นตอนด้านล่างเก็บเป็นคู่มือทั่วไป ไม่ต้องสร้างฐานข้อมูลซ้ำ

1. Login และสร้าง D1:

```sh
npx wrangler login
npx wrangler d1 create mymoney
```

2. นำ database_id ที่ได้ไปแทนค่าศูนย์ใน `wrangler.jsonc`. เพิ่ม custom domain ใน config เช่น `"routes": [{"pattern":"money.example.com","custom_domain":true}]` โดยเปลี่ยนเป็น domain ของคุณ; คง workers_dev=false และ preview_urls=false
3. สร้าง Cloudflare Access self-hosted application ครอบ domain นี้ทุก path และ allow เฉพาะอีเมลคุณ. จด team domain และ application AUD แล้วตั้ง secrets (คำสั่งจะถามค่าทีละตัว):

```sh
npx wrangler secret put ACCESS_TEAM_DOMAIN
npx wrangler secret put ACCESS_AUDIENCE
npx wrangler secret put ACCESS_ALLOWED_EMAIL
npx wrangler secret put APP_ORIGIN
```

APP_ORIGIN ใช้ `https://money.example.com` ของจริง ไม่ใช้ localhost. ถ้า Worker ยังไม่เคยสร้างและคำสั่ง secret ถามว่าจะสร้าง Worker หรือไม่ ให้สร้างชื่อ mymoney โดยคง hostname สาธารณะปิดไว้ก่อน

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

5. เปิด custom domain, login ด้วยอีเมลที่อนุญาต แล้วตรวจ `/api/health` ต้องได้ `database: ready`. ทดสอบ session ที่ไม่ login ต้องถูก Access กันไว้ และอีเมลอื่นต้องเข้าไม่ได้

ก่อน release ตรวจข้อจำกัด dependency และรายการ T34 ใน [รายงาน Phase 0](phase-0-verification.md). วิธี deploy นี้ยังไม่ได้ยืนยันกับ account/domain จริงของคุณ

อ้างอิง: [OpenNext setup/deploy](https://opennext.js.org/cloudflare/get-started), [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/local-management/create-local-tunnel/)
