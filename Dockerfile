# ใช้ Base Image ของ Bun ตัวล่าสุด
FROM oven/bun:1

# ตั้งโฟลเดอร์ทำงาน
WORKDIR /app

# 1. ลง Backend Dependencies
RUN apt-get update && apt-get install -y postgresql-client && rm -rf /var/lib/apt/lists/*
COPY package.json bun.lock ./
# ลงแบบ production เพื่อความเบา
RUN bun install

# 2. ก๊อปปี้โค้ดทั้งหมดลงไป
COPY . .

# 3. สร้าง Prisma Client (เพื่อให้รู้จัก Database)
RUN bun prisma generate
# ---------------------------------------------------
# 4. Build Frontend (ทำในนี้เลย ตัดปัญหา Path ผิด)
# ---------------------------------------------------
WORKDIR /app/frontend
RUN bun install
RUN bun run build

# กลับมาที่โฟลเดอร์หลัก
WORKDIR /app

# เปิดประตู Port 3000
EXPOSE 3000

# คำสั่งรัน Server
CMD ["bun", "src/index.ts"]