# 🔍 วิธีแก้ปัญหา HMR ไม่ทำงาน

## ขั้นตอนการ Debug:

### 1. เช็ค Dev Server
```bash
cd frontend
npm run dev
```

ดูที่ terminal ต้องเห็น:
- ✅ `VITE v7.x.x ready in xxx ms`
- ✅ `➜ Local: http://localhost:5173/`
- ✅ `➜ Network: http://xxx.xxx.xxx.xxx:5173/`

### 2. เช็ค Browser Console (F12)
เปิด http://localhost:5173 แล้วดูที่ Console tab:
- ❌ ถ้าเห็น WebSocket error → ปัญหา HMR connection
- ❌ ถ้าเห็น 404 error → ปัญหา routing
- ✅ ถ้าไม่มี error → HMR ควรทำงาน

### 3. ทดสอบ HMR
1. เปิด `src/test-hmr.tsx`
2. แก้ข้อความ "Test: Change this text..."
3. กด Cmd+S (macOS) หรือ Ctrl+S (Windows)
4. ดูที่ terminal ต้องเห็น:
   ```
   [vite] hmr update /src/test-hmr.tsx
   ```

### 4. ถ้ายังไม่ work ลองนี้:

#### A. ลบ cache แล้วรันใหม่
```bash
rm -rf node_modules/.vite dist
npm run dev
```

#### B. เช็ค network tab (F12 → Network)
- ดูว่ามี WebSocket connection (ws://localhost:5173)
- Status ต้องเป็น "101 Switching Protocols"

#### C. ลองปิด Browser Extensions
บาง extension (เช่น ad blocker) อาจบล็อก WebSocket

#### D. ลองเปลี่ยน browser
Chrome/Firefox/Safari บางทีมีปัญหาต่างกัน

#### E. เช็ค Firewall/Antivirus
อาจบล็อก WebSocket connection

### 5. ถ้ายังไม่ work ลอง config อื่น:

#### แก้ vite.config.ts
```typescript
export default defineConfig({
  server: {
    hmr: {
      overlay: true,
      // ลองเพิ่มนี้
      timeout: 5000,
    },
    watch: {
      // เปลี่ยนจาก polling เป็น native
      usePolling: false, 
    }
  }
})
```

#### หรือลองแบบนี้ (สำหรับ Docker/WSL)
```typescript
export default defineConfig({
  server: {
    watch: {
      usePolling: true,
      interval: 1000, // เพิ่มจาก 100
    }
  }
})
```

## ✅ วิธีทดสอบว่า HMR ทำงาน:
1. เปิด http://localhost:5173
2. เปิด Browser DevTools (F12) → Console tab
3. แก้ไฟล์ .tsx และ save
4. ดูที่ Console ต้องเห็น: `[vite] hot updated: /src/xxx.tsx`
5. หน้าเว็บต้อง update โดยไม่ refresh

## 🆘 ถ้ายังไม่ได้ลอง:
- Restart VSCode/Editor
- Restart Terminal
- Restart computer (จริงๆ นะ บางทีมัน work)

