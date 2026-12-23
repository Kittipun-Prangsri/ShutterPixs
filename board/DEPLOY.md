# Deploy: board.shutterpixsgallery.site

ระบบเดิม (backend/ พอร์ต 3005) ไม่ถูกแตะ — บอร์ดรันที่พอร์ต **3000** ผูกกับ 127.0.0.1 เท่านั้น

## 1) เตรียม DB (ทำครั้งเดียว — ต้องต่อ 192.168.100.145:5432 ได้)
```bash
cd board
npm install
npm run db:migrate   # สร้าง schema "board" (ไม่แตะตารางอื่นใน eventgallery)
npm run db:seed      # หมวดหมู่ + แพ็กเกจตัวอย่าง
```
`.env.local` ต้องมี DB_PASSWORD จริง และ AUTH_SECRET (สร้างให้แล้ว)

## 2) รันบอร์ด
```bash
npm run build
npm run start:tunnel          # http://127.0.0.1:3000
```
รันค้างไว้ถาวรด้วย pm2: `npx pm2 start npm --name shutterpixs-board -- run start:tunnel && npx pm2 save`

## 2.1) อัปเดตเวอร์ชันใหม่ (ทำทุกครั้งที่มีฟีเจอร์ใหม่)
**ทางลัด (ยังไม่ได้ทดสอบบน Windows จริง — ครั้งแรกให้ดูผลทีละขั้น):**
```
powershell -ExecutionPolicy Bypass -File scripts\update.ps1
```
สคริปต์ตรวจก่อนว่ามี `NEXT_PUBLIC_SITE_URL` ใน `.env.local` และถามว่าสำรอง DB แล้วหรือยัง จากนั้นรัน `git pull`, `npm install`, `db:migrate`, `build` ตามลำดับ **หยุดทันทีที่ขั้นไหนล้ม** แล้วรีสตาร์ตด้วย pm2 และรัน smoke test ให้ ถ้าไม่ได้ใช้ pm2 จะบอกให้ Ctrl+C แล้วรัน `npm run start:tunnel` เอง (ใส่ `-Yes` เพื่อข้ามคำถามสำรอง DB) หรือจะรันทีละบรรทัดตามด้านล่างก็ได้

PowerShell บน Windows ไม่รองรับ `&&` ให้รันทีละบรรทัดในโฟลเดอร์ `board`:
```
git pull
npm install
npm run db:migrate
npm run db:seed
npm run build
npm run start:tunnel
```
- **สำรอง DB ก่อน `db:migrate` ทุกครั้ง** (บาง migration ย้ายข้อมูล เช่น 0011 ย้ายรูปเดิมเข้าอัลบั้ม)
- **ตรวจหลังอัปเดตทุกครั้ง** (ถ้าเซิร์ฟเวอร์รันอยู่แล้ว เปิดหน้าต่างใหม่): `npm run smoke -- https://board.shutterpixsgallery.site` ตรวจว่าเว็บและ DB ทำงาน หน้าหลักเปิดได้ ลิงก์ใน sitemap/ตัวอย่างแชร์เป็นโดเมนจริงไม่ใช่ localhost หน้า 404 เป็นของใหม่ และหน้าแอดมิน/ส่งออก CSV ปิดจากคนทั่วไป ถ้าข้อไหนขึ้น FAIL จะบอกสาเหตุที่น่าจะเป็นต่อท้าย (อ่านอย่างเดียว ไม่แก้ข้อมูล)
- `db:migrate` ทำซ้ำได้ปลอดภัย รันเฉพาะ migration ที่ยังไม่เคยรัน
- `db:seed` ซิงก์เรทราคา 15 แพ็กเกจเข้า DB (ทำซ้ำได้ ไม่ซ้ำรายการ)
- ถ้าเปิดหน้าไหนแล้วขึ้น 404 หลังอัปเดต แปลว่ายังรัน build เก่าอยู่ ต้อง `npm run build` แล้วเริ่มเซิร์ฟเวอร์ใหม่
- ถ้าใช้ pm2: `npx pm2 restart shutterpixs-board --update-env` หลัง build (ชื่อดูจาก `pm2 list`; สคริปต์ update.ps1 ใช้ชื่อนี้เป็นค่าเริ่มต้น เปลี่ยนด้วย `-Pm2Name`)

## 2.1.1) เปลี่ยนเซิร์ฟเวอร์ตัวเก่าเป็นตัวใหม่อย่างปลอดภัย
ถ้า build แล้วแต่หน้าเว็บยังเป็นเวอร์ชันเก่า (เช่น sitemap ยังขึ้น `localhost`) แปลว่าโปรเซสเก่ายังรับพอร์ต 3000 อยู่ ใช้ (ยังไม่ได้ทดสอบบน Windows จริง):
```
powershell -ExecutionPolicy Bypass -File scripts\restart.ps1
```
สคริปต์จะแสดงว่าอะไรฟังพอร์ตอยู่ และปิดให้เฉพาะ `node.exe` ของโฟลเดอร์ `board` นี้เท่านั้น (ถามยืนยันก่อน) ถ้าเป็นโปรแกรมอื่นหรือโฟลเดอร์อื่นจะไม่ปิดและหยุดทันที (ระบบเก่าพอร์ต 3005 ไม่ถูกแตะ) จากนั้นเปิด `npm run start:tunnel` ในหน้าต่างนั้น ให้เปิดหน้าต่างค้างไว้ และ **รันสคริปต์ในหน้าต่าง PowerShell บนเครื่อง Windows โดยตรง** ไม่ใช่ใน Terminal ที่ต่อ ssh เพราะเซิร์ฟเวอร์จะหยุดเมื่อ ssh หลุด

## 2.2) ค่าใน `.env.local`
| ตัวแปร | ใช้ทำอะไร |
|---|---|
| `DB_HOST` `DB_PORT` `DB_USER` `DB_PASSWORD` `DB_NAME` (หรือ `DATABASE_URL`) | เชื่อม Postgres |
| `AUTH_SECRET` | คีย์เซ็นเซสชัน (`openssl rand -base64 32`) ห้ามเปลี่ยนหลังเปิดใช้ ไม่งั้นทุกคนถูกล็อกเอาต์ |
| `NEXT_PUBLIC_SITE_URL` | `https://board.shutterpixsgallery.site` ใช้ใน sitemap, ตัวอย่างแชร์, ลิงก์ในบอท LINE |
| `NEXT_PUBLIC_PHONE` `..._LINE_URL` `..._FACEBOOK_URL` `..._INSTAGRAM_URL` `..._TIKTOK_URL` | ช่องทางติดต่อ ถ้าเว้นว่างจะซ่อน |
| `BOOKING_DAILY_CAPACITY` | จำนวนงานต่อวัน (ค่าเริ่มต้น 1) |
| `SHOP_ADDRESS` `SHOP_MAP_URL` | ที่ตั้งและลิงก์แผนที่ (https) ที่บอท LINE ตอบเมื่อลูกค้าพิมพ์ "ที่ตั้ง/สาขา" อ่านตอนรัน ไม่ต้อง build ใหม่ ถ้าเว้นว่างบอทจะบอกว่าแอดมินจะส่งให้ |
| `LINE_CHANNEL_ACCESS_TOKEN` `LINE_CHANNEL_SECRET` `LINE_ADMIN_USER_ID` | บอท LINE และแจ้งเตือนเจ้าของ ถ้าเว้นว่างบอทจะปิด |

ตัวแปรที่ขึ้นต้น `NEXT_PUBLIC_` ถูกฝังตอน build ต้อง `npm run build` ใหม่ทุกครั้งที่แก้ **ห้ามใส่ความลับใน `.env.example` และห้าม commit `.env.local`**

## 2.3) บอท LINE
1. LINE Developers Console → Messaging API → ใส่ **Webhook URL** `https://board.shutterpixsgallery.site/api/line/webhook` แล้วกด Verify และเปิด Use webhook
2. คัดลอก Channel secret และ Channel access token (long-lived) ใส่ `.env.local` แล้ว build ใหม่
3. `LINE_ADMIN_USER_ID` คือ userId ของเจ้าของ (ขึ้นต้น `U`) ไว้รับแจ้งเตือนเมื่อมีจองใหม่หรือลูกค้ายกเลิก
4. Webhook ใช้ได้ทีละที่เดียว ถ้าบอทเก่า (`backend/`) ยังชี้อยู่ที่เดิมต้องสลับมาที่ลิงก์ใหม่
5. ลูกค้าพิมพ์ "ราคา", "คิว", "แต่งงาน/บวช/ปริญญา", "ผลงาน" หรือส่งรหัสจอง `SP-…` ได้ บอทตอบจากข้อมูลจริงในระบบ

## 2.4) สรุปประจำวันเข้า LINE และตรวจสุขภาพระบบ
ทุกเช้าระบบส่งสรุปเข้า LINE เจ้าของ: งานพรุ่งนี้ (ชื่อ เบอร์โทร และเตือนถ้ายังไม่ยืนยัน) จำนวนงาน 7 วันข้างหน้า และรายการที่รอยืนยัน ถ้าไม่มีอะไรต้องแจ้งก็ไม่ส่ง และส่งซ้ำในวันเดียวกันไม่ได้
1. ใส่ `CRON_SECRET=` ใน `.env.local` เป็นสตริงสุ่มยาว ๆ (`openssl rand -base64 24`) แล้ว build ใหม่ ต้องตั้ง LINE ครบด้วย
2. ตั้ง Windows Task Scheduler ให้รันทุกวันตอนเช้า (PowerShell ในครั้งเดียว, เปลี่ยนเวลาและความลับเอง):
```
schtasks /Create /SC DAILY /ST 08:00 /TN "ShutterPixs Digest" /TR "curl.exe -s -X POST -H \"Authorization: Bearer ใส่CRON_SECRETที่นี่\" https://board.shutterpixsgallery.site/api/cron/digest"
```
ความลับจะอยู่ในรายการงานของ Task Scheduler ให้ใช้บัญชี Windows ที่ไม่แชร์กับคนอื่น ถ้าตั้งค่าไม่ครบ endpoint ตอบ 503 และไม่ส่งอะไร
3. ตรวจว่าเว็บและ DB ยังทำงาน: `https://board.shutterpixsgallery.site/api/health` ตอบ `{"ok":true}` (200) เมื่อปกติ และ 503 เมื่อต่อ DB ไม่ได้ ใช้กับบริการเฝ้าดูเว็บฟรี เช่น UptimeRobot ได้

## 2.5) รับชำระมัดจำและสลิป
1. หลังอัปเดต (มี migration) เข้า **แอดมิน → วิธีชำระเงิน** ตั้ง % มัดจำ, บัญชีธนาคาร (สูงสุด 3) และพร้อมเพย์ (เบอร์/เลขบัตร) ข้อมูลเก็บในฐานข้อมูล ไม่อยู่ใน git
2. สแกน QR พร้อมเพย์ด้วยแอปธนาคารของคุณเองหนึ่งครั้ง ตรวจว่าชื่อผู้รับและยอดถูกต้อง
3. ลูกค้าส่งคำขอจอง → ปุ่ม "ชำระมัดจำเพื่อล็อกคิว" → แนบสลิป → LINE ของเจ้าของเด้ง → ตรวจที่ **คิวจอง → แท็บ "รอตรวจสลิป"** แล้วกด "ยืนยันยอด" (ยอดรับแล้วเพิ่มเอง และการจองที่รอยืนยันจะเปลี่ยนเป็น "ยืนยันแล้ว" เมื่อมัดจำครบ)
4. สลิปเก็บใน `UPLOAD_DIR/p/` (ส่วนตัว เปิดผ่านเว็บไม่ได้นอกจากแอดมินหรือเจ้าของการจอง) อย่าลืมรวมโฟลเดอร์นี้ในการสำรองข้อมูล

## 3) ชี้ Cloudflare Tunnel (ทำเองที่ Dashboard)
Zero Trust → Networks → Tunnels → เลือก tunnel → Public Hostname →
`board.shutterpixsgallery.site` แก้ Service จาก `http://localhost:3005` เป็น `http://localhost:3000`

(ถ้ายังต้องการระบบเดิม ให้เพิ่ม hostname อื่น เช่น booking.shutterpixsgallery.site → `http://localhost:3005`)

## 4) หลังเปิด
- สมัครบัญชีของคุณเป็นคนแรกทันที → ได้เป็น admin อัตโนมัติ
- ตั้ง NEXT_PUBLIC_*_URL / NEXT_PUBLIC_PHONE ใน .env.local เพื่อแสดงช่องทางติดต่อ (แล้ว build ใหม่)
- สำรองโฟลเดอร์ `.data/uploads` (รูปในแกลเลอรี) และฐานข้อมูลเป็นประจำ
- ส่ง `https://board.shutterpixsgallery.site/sitemap.xml` ใน Google Search Console เอง
- ดาวน์โหลดรายการจองเป็น CSV ได้ที่หน้า `/booking/admin` (ไว้ทำบัญชี)
