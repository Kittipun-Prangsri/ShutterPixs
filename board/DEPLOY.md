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
รันค้างไว้ถาวรด้วย pm2: `npx pm2 start npm --name board -- run start:tunnel && npx pm2 save`

## 3) ชี้ Cloudflare Tunnel (ทำเองที่ Dashboard)
Zero Trust → Networks → Tunnels → เลือก tunnel → Public Hostname →
`board.shutterpixsgallery.site` แก้ Service จาก `http://localhost:3005` เป็น `http://localhost:3000`

(ถ้ายังต้องการระบบเดิม ให้เพิ่ม hostname อื่น เช่น booking.shutterpixsgallery.site → `http://localhost:3005`)

## 4) หลังเปิด
- สมัครบัญชีของคุณเป็นคนแรกทันที → ได้เป็น admin อัตโนมัติ
- ตั้ง NEXT_PUBLIC_*_URL / NEXT_PUBLIC_PHONE ใน .env.local เพื่อแสดงช่องทางติดต่อ (แล้ว build ใหม่)
- สำรองโฟลเดอร์ `.data/uploads` (รูปในแกลเลอรี) เป็นประจำ
