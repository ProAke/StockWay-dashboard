# 💎 StockWay — คลังของอัจฉริยะด้วย Diamond Multi-Brain

ระบบจัดเก็บของทุกประเภทที่ **ถ่ายรูปแล้วจำได้ว่าคืออะไร อยู่ที่ไหน เคยอยู่ที่ไหน และยังใหม่กี่ %**
สร้างด้วย **Nuxt 3** รันผ่านเว็บเบราว์เซอร์ได้ทุก OS (Windows / macOS / Linux) ไม่ต้องติดตั้งแอปเพิ่ม

> ยอดเอไอ · สมองเพชร — Brain Core สถาปัตยกรรม L0–L5 ยกมาจากโปรเจกต์ multi-brain

---

## ✨ ความสามารถ

| ความสามารถ | รายละเอียด |
|---|---|
| 📸 **ถ่ายรูปเข้าคลัง** | ใช้กล้องจาก Chrome/เบราว์เซอร์ (`getUserMedia`) หรืออัปโหลดรูป |
| 👁️ **Vision Brain** | ระบุชื่อของ หมวดหมู่ หน่วย และวันหมดอายุจากรูป + สีเด่น + คำใบ้ |
| 📍 **Location Brain** | ตำแหน่ง 4 ชั้น: คลัง/สถานที่ › โซน › ชั้น/แถว › กล่อง/หีบห่อ |
| 🧾 **Memory Brain** | ประวัติการเคลื่อนย้ายทุกครั้ง — ของชิ้นนี้เคยอยู่ไหน ตอนนี้อยู่ไหน |
| 🌱 **Freshness Brain** | ความใหม่เป็น % (ใหม่ = 100%) ลดตามอายุและหมวดหมู่ |
| ⏰ **Expiry Brain** | อาหาร/ของเน่าเสียง่าย — เตือนใกล้หมดอายุและหมดอายุแล้ว |
| ⚡ **Real-time** | SSE (`/api/events`) อัปเดตทุกหน้าจอทันทีเมื่อสมองทำงาน |
| 💎 **Diamond Brain** | ถาม-ตอบภาพรวมคลังเป็นภาษาไทย |
| 🌐 **ทุก OS** | รันเป็น web service — เปิดจากเบราว์เซอร์เครื่องไหนก็ได้ |
| 📱 **PWA มือถือ** | ติดตั้งลงหน้าจอโฮม Android/iPhone · กล้อง · เต็มจอ · ออฟไลน์ได้ |

## 🚀 เริ่มใช้งาน

```bash
npm install --legacy-peer-deps
npm run dev
```

เพื่อใช้บนมือถือในวง LAN ให้ตั้ง URL สาธารณะ (ใช้สร้าง QR):

```bash
NUXT_PUBLIC_PUBLIC_APP_URL=https://stockway.example.com npm run dev
```

เปิด http://localhost:3000

> ถ้าต้องการให้เครื่องอื่นในวง LAN เปิดได้: dev server ผูกกับ `0.0.0.0:3000` อยู่แล้ว
> และกล้องในเบราว์เซอร์ต้องการ **HTTPS หรือ localhost** — ถ้าเปิดผ่าน IP ในวง LAN ให้ใช้ reverse proxy ที่มี TLS (เช่น Caddy / nginx) หรือใช้ `localhost` บนเครื่องนั้น

### Production

```bash
npm run build
node .output/server/index.mjs
```

## 📱 ใช้บนมือถือ Android / vivo Y20 (PWA — ไม่ต้องลง APK)

StockWay เป็น **PWA (Progressive Web App)** ติดตั้งลงมือถือได้เหมือนแอปจริง — มีไอคอนบนหน้าจอโฮม
เปิดเต็มจอ ไม่มีแถบที่อยู่เว็บ ใช้กล้องได้ และเก็บข้อมูลในเครื่องเพื่อใช้งานต่อเมื่อสัญญาณหลุด

### ขั้นตอนบน vivo Y20 (Android + Chrome)

1. เปิด StockWay ด้วย **Chrome** (ต้องเป็น `https://…` — กล้องทำงานเฉพาะ secure context)
2. แตะเมนู **⋮** มุมขวาบน → **“ติดตั้งแอป”** (หรือ “เพิ่มไปที่หน้าจอหลัก”)
3. เปิดจากไอคอน **StockWay** บนหน้าจอโฮม — ใช้งานได้เลย
4. ครั้งแรกที่กด 📸 เปิดกล้อง ให้อนุญาตสิทธิ์ **กล้อง** ให้ Chrome

> หน้า **/install** ในแอปมี QR ให้สแกนจากเครื่องอื่น + ขั้นตอนแบบทีละสเต็ป

### สิ่งที่ปรับมาเพื่อมือถือ
- **แถบล่าง (bottom nav)** 5 ช่อง + ปุ่มถ่ายรูป FAB กลางจอ — กดด้วยนิ้วโป้งได้
- **ปุ่ม/ช่องกรอกขนาด ≥ 44px** และฟอนต์ 16px กัน iOS/Android ซูมเอง
- **กล้อง** ไล่ลอง constraint 3 ระดับ (`facingMode: environment` → fallback) + ข้อความบอกสาเหตุเมื่อถูกปฏิเสธสิทธิ์
- **ออฟไลน์**: เก็บคลังสำเนาล่าสุดใน `localStorage`, บันทึกของใหม่ตอนไม่มีเน็ตเข้าคิว แล้วซิงก์อัตโนมัติเมื่อกลับมาออนไลน์
- **Service worker**: network-first สำหรับข้อมูลสด, cache-first สำหรับ asset, หน้า `/offline` เป็น fallback
- **ปลอดภัยกับรอยบาก**: ใช้ `viewport-fit=cover` + `env(safe-area-inset-*)`

### หน้าใหม่
| หน้า | ใช้ทำอะไร |
|---|---|
| `/install` | QR + ขั้นตอนติดตั้งเป็นแอป (แยกคำแนะนำ Android / iPhone) |
| `/settings` | เวอร์ชัน, สถานะติดตั้ง/เชื่อมต่อ, ปุ่มซิงก์ทันที, ล้างแคชในเครื่อง |
| `/offline` | หน้า fallback เมื่อไม่มีเน็ต |

### ตัวเลือกเสริม: ทำเป็นไฟล์ APK จริง
ถ้าต้องการแจกเป็น `.apk` ให้ติดตั้งบนเครื่องโดยตรง ให้ห่อ PWA นี้ด้วย **Bubblewrap** (Google) หรือ **PWABuilder**:

```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://<โดเมนของคุณ>/manifest.webmanifest
bubblewrap build      # ได้ app-release-signed.apk
```

หรืออัปโหลด URL ไปที่ <https://www.pwabuilder.com> แล้วดาวน์โหลด APK/AAB
(ต้องมี URL แบบ https ที่เข้าถึงได้จากมือถือ)

## 🧠 สถาปัตยกรรมสมอง (Brain Core L0–L5)

```
L5 Domain Shell   server/utils/brains.ts      Diamond · Vision · Location · Freshness · Expiry · Memory
L4 Client UI      pages/, components/         แดชบอร์ด · คลังของ · ถ่ายรูป · สถานะสมอง · รายละเอียดของ
L3 Surface        server/api/                 REST + SSE (/api/events) + ถามสมอง (/api/brain/ask)
L2 Retrieval      server/utils/vault.ts       Thai-aware tokenize (bigram) + weighted scoring
L1 Vault          server/utils/store.ts       JSON vault + atomic write + SSE pub/sub
L0 Sync           server/utils/seed.ts        seed ข้อมูลตัวอย่าง 3 สภาพแวดล้อม
```

### สมองทั้ง 6 ทำงานร่วมกัน

| สมอง | หน้าที่ |
|---|---|
| 💎 Diamond Brain | แกนกลาง ประสานทุกสมอง ตอบคำถามคลัง |
| 👁️ Vision Brain | ระบุตัวตนจากรูปถ่าย (ตั้งค่า AI จริงได้ผ่าน env) |
| 📍 Location Brain | จดจำและอัปเดตตำแหน่งแบบลำดับชั้น |
| 🌱 Freshness Brain | คำนวณความใหม่ 0–100% |
| ⏰ Expiry Brain | ติดตามวันหมดอายุ |
| 🧾 Memory Brain | เก็บประวัติการย้าย + synapses |

### สูตรความสด (Freshness)

```
ไม่ีวันหมดอายุ:  freshness = 100 − (อายุวัน / อายุการเก็บของหมวด) × 100
มีวันหมดอายุ:   freshness = min(สูตรข้างบน, เหลือกี่วัน / อายุใช้งานทั้งหมด × 100)
```

| หมวด | อายุการเก็บ |
|---|---|
| อาหารสด | 7 วัน |
| อาหารแช่แข็ง | 90 วัน |
| เครื่องดื่ม | 120 วัน |
| อาหารแห้ง/กระป๋อง | 365 วัน |
| เสื้อผ้า | 1,095 วัน |
| อิเล็กทรอนิกส์ | 1,825 วัน |
| เครื่องใช้ในบ้าน / เอกสาร | 3,650 วัน |

สถานะ: `ใหม่ ≥70%` · `เริ่มเก่า ≥40%` · `เก่า ≥15%` · `ใกล้หมดอายุ ≤7 วันหรือ <15%` · `หมดอายุแล้ว`

## 🔌 API

| Method | Path | หน้าที่ |
|---|---|---|
| GET | `/api/items?q=&category=&warehouse=&status=&sort=` | ค้นหา/กรองรายการ (Thai-aware) |
| POST | `/api/items` | เพิ่มของเข้าคลัง |
| GET | `/api/items/:id` | รายละเอียด + freshness/status |
| PATCH | `/api/items/:id` | แก้ไขข้อมูล |
| POST | `/api/items/:id/move` | ย้ายตำแหน่ง + บันทึกประวัติ |
| DELETE | `/api/items/:id` | ลบ |
| POST | `/api/brain/recognize` | Vision Brain — วิเคราะห์รูป |
| GET | `/api/brain/status` | สถานะสมอง + activity feed |
| POST | `/api/brain/ask` | ถาม Diamond Brain |
| GET | `/api/locations` | ต้นไม้ตำแหน่งทั้งคลัง |
| GET | `/api/events` | **SSE real-time stream** |

## 🤖 ต่อ AI จริง (Vision)

ระบบใช้ Vision Brain โหมดจำลองโดยไม่ต้องตั้งค่า — ถ้าต้องการต่อ AI จริง:

```bash
NUXT_VISION_API_URL=https://your-ai.example.com/analyze \
NUXT_VISION_API_KEY=xxxx \
npm run dev
```

## 💾 ที่เก็บข้อมูล

- ไฟล์เดียวที่ `.data/stockway.json` (สร้างอัตโนมัติพร้อมข้อมูลตัวอย่าง 14 รายการ ใน 3 สถานที่)
- เขียนแบบ atomic (tmp + rename) — ปลอดภัยเมื่อรันบน OS ใดก็ได้
- ลบไฟล์นี้เพื่อรีเซ็ตคลัง

## 🗺️ Roadmap

- [ ] ต่อ Vision AI จริง (OpenAI / Gemini / local model)
- [ ] สแกนบาร์โค้ด / QR บนกล่อง
- [ ] แจ้งเตือนผ่าน LINE / อีเมลเมื่อของใกล้หมดอายุ
- [ ] MCP server ให้ AI ภายนอกเรียกใช้สมอง
- [ ] Multi-user + สิทธิ์ตามโซน

## 📦 Stack

Nuxt 3 · Vue 3 · TypeScript · Nitro · SSE · JSON vault (zero external DB)
