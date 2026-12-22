# ShutterPixs Board
```bash
cp .env.example .env.local   # ใส่รหัสผ่าน DB จริง และ AUTH_SECRET (openssl rand -base64 32)
npm install
npm run db:migrate && npm run db:seed
npm run dev                  # http://localhost:3000
```
ถ้ายังไม่ตั้ง DB จะใช้ PGlite ในเครื่อง (เฉพาะ dev) ดูแผนงานใน [PLAN.md](PLAN.md)
