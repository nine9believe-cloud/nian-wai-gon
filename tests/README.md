# ชุดทดสอบ (ไม่จำเป็นต่อการเล่นหรือ deploy)

ใช้ Postgres จริงรัน migration จริง แล้วครอบด้วยเซิร์ฟเวอร์ที่จำลอง API ของ Supabase

ต้องมี: Postgres 15 ขึ้นไป (superuser `postgres` แบบ trust), [Bun](https://bun.sh), และ `npm i -D playwright && npx playwright install chromium`

```sh
export PGHOST=localhost PGPORT=5432 PGUSER=postgres
tests/reset-db.sh                      # สร้างฐานข้อมูลชื่อ nian ใหม่ (ลบของเดิม)
bun test tests/rules.test.ts           # กติกา สิทธิ์ และการรั่วของข้อมูล 32 ชุด
tests/build.sh && bun tests/server.ts  # เปิดเกมที่ http://localhost:4173
bun tests/e2e.ts                       # เปิดอีกหน้าต่าง: เล่นจริงหลายเบราว์เซอร์ ~3 นาที
```
