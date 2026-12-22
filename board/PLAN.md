# ShutterPixs Board — แผนพัฒนา

เว็บบอร์ดชุมชนช่างภาพ โดย **ระบบจองเป็นโมดูลย่อย** (`/booking`) ใช้ผู้ใช้และฐานข้อมูลร่วมกัน

## Stack
Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind v4 · Drizzle ORM · PostgreSQL · jose (JWT cookie) · bcryptjs · react-markdown + sanitize

## ฐานข้อมูล
ตารางทั้งหมดอยู่ใน Postgres schema `board` (รวมตาราง migration) จึงไม่ชนกับตารางเดิมใน DB `eventgallery`
ตั้งค่าผ่าน `DATABASE_URL` (ต้องเป็น `postgresql://…`) หรือชุด `DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME`
ไม่มีค่าที่ใช้ได้ → dev ใช้ PGlite (`.data/`), production จะ error โดยตั้งใจ

## สถานะ
### ระยะที่ 1 — ฐานบอร์ด + จอง (เสร็จแล้ว)
สมัคร/ล็อกอิน (คนแรก = admin), หมวดหมู่, กระทู้, ตอบกลับ (+อ้างถึง), ไลก์, Markdown ปลอดภัย, ปักหมุด/ล็อก/ลบ (mod),
ค้นหา, โปรไฟล์, ธีมสว่าง/มืด, rate limit, validation (zod)
โมดูลจอง: แพ็กเกจ, ฟอร์มจอง (ราคาคำนวณฝั่ง server, รหัสสุ่ม 6 หลัก ไม่เขียนทับ), หน้า admin จัดการสถานะ

### ระยะที่ 2 — คุณภาพและความปลอดภัย
- [ ] เทสต์อัตโนมัติ (Vitest + Playwright) — ตอนนี้ทดสอบ flow ด้วยสคริปต์มือแล้วเท่านั้น
- [ ] Rate limit ผ่าน Redis (ตอนนี้เป็น in-memory ใช้ได้เฉพาะ instance เดียว)
- [ ] CSRF/Origin check เพิ่ม, CSP header, security headers
- [ ] ยืนยันอีเมล, ลืมรหัสผ่าน, ลบ/แก้ไขโพสต์ของตัวเอง
- [ ] ค้นหาภาษาไทยที่ดีขึ้น (pg_trgm หรือ Meilisearch) — ตอนนี้ใช้ ILIKE
- [x] ปฏิทินคิวว่าง `/booking/calendar`, จำกัดคิวต่อวัน (`BOOKING_DAILY_CAPACITY`, advisory lock กันจองชนกัน), ปิดวันโดย admin, เช็คสถานะ+ลำดับคิว `/booking/status`

### ระยะที่ 3 — ประสบการณ์ชุมชน
- [x] อัปโหลดรูป + แกลเลอรี `/gallery` (sharp → WebP 2400px + thumbnail 640px, ลบ EXIF, หมุนตาม orientation, เก็บบนดิสก์ผ่าน `lib/storage.ts`)
- [ ] ย้าย storage ไป S3/R2 (เขียน driver ใน `lib/storage.ts` ที่เดียว) และแนบรูปในกระทู้
- [x] แจ้งเตือน in-app (ออแกไนซ์/รายงาน)
- [ ] แจ้งเตือนผ่าน LINE/อีเมล, @mention, ติดตามกระทู้/หมวด
- [ ] ระบบ reputation/badge, รายงานโพสต์ + คิวม็อดเดอเรเตอร์
- [ ] Realtime (SSE) สำหรับตอบกลับใหม่, infinite scroll
- [ ] ย้ายข้อมูลจองเดิมจาก Firestore เข้า `board.bookings`

### ออแกไนซ์ (ลงรายชื่อฟรี, admin อนุมัติ)
- [x] ขั้น 1: ตาราง `organizers` + สถานะ pending/approved/rejected, ฟอร์มโปรไฟล์ `/organizers/me`, คิวอนุมัติ `/organizers/admin`, รูปผูกโปรไฟล์ (ซ่อนจนอนุมัติ), แก้โปรไฟล์ = ส่งตรวจใหม่
- [x] ขั้น 2: หน้า `/organizers` (กรองประเภทงาน/จังหวัด) + `/organizers/[slug]`, เมนู, ส่วน "ออแกไนซ์แนะนำ" บนหน้าแรก, ปุ่มสอบถาม (LINE/โทร/Facebook)
- [x] หน้า `/wedding`: เช็กลิสต์ย้อนหลังจากวันงาน (21 งาน), งบประมาณ, คู่มือ+ตัวช่วยร่างการ์ดเชิญ 3 แบบ, แพ็กเกจช่างภาพ, ออแกไนซ์งานแต่ง (ข้อมูลแผนเก็บใน localStorage ไม่ขึ้น server)
- [x] เมนูแฮมเบอร์เกอร์บนมือถือ (ก่อนหน้านี้มือถือไม่มีเมนูนำทาง)
- [ ] ซิงก์แผนงานแต่งเข้าบัญชี (ตอนนี้ผูกกับเบราว์เซอร์เครื่องเดียว) และการ์ดเชิญออนไลน์แชร์ผ่าน LINE
- [x] ขั้น 3: แจ้งเตือนในเว็บ (กระดิ่ง + `/notifications`), แจ้งลบรูป `/gallery/[id]/report` (ไม่ต้องสมัคร) + `/admin/reports`, หน้ารวม `/admin`, จำกัดการสร้างโปรไฟล์ 3/วัน/IP

### ระยะที่ 4 — ขยายระบบ
- [ ] LINE Login + ผูกบอทเดิม (webhook ค้นรหัสจองจาก Postgres)
- [ ] ชำระมัดจำ (PromptPay QR), ปฏิทินคิวช่างภาพ
- [ ] PWA/มือถือ, i18n (ไทย/อังกฤษ), RSS, SEO/OG image
- [ ] Observability (Sentry, log กลาง), CI/CD
