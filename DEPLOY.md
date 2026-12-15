# 🚀 Deploy StockWay → appstock.uarea.in

> โค้ดพร้อม deploy แล้ว (branch `main` มี PR #3 แล้ว) — เลือกวิธีใดวิธีหนึ่งด้านล่าง

---

## ⚠️ สิ่งที่ต้องรู้ก่อน (สำคัญมาก)

StockWay เก็บข้อมูลคลังเป็นไฟล์ `.data/stockway.json` บนดิสก์ของเซิร์ฟเวอร์
ดังนั้น **ต้อง deploy บนเครื่องที่มีดิสก์ถาวร** (VPS / เซิร์ฟเวอร์ของตัวเอง / container ที่มี volume)

| โฮสติ้ง | ใช้ได้เลยไหม | หมายเหตุ |
|---|---|---|
| **VPS / เซิร์ฟเวอร์ตัวเอง** | ✅ แนะนำ | ข้อมูลอยู่บนดิสก์ถาวร ไม่หาย |
| **โฮสติ้ง Plesk (เช่าโฮส)** | ✅ ได้ **ถ้าแผนรองรับ Node.js** | ดูวิธี D — เช็กเมนู Node.js ใน Plesk ก่อน |
| Render / Railway / Fly.io | ✅ ได้ | ต้องเปิด persistent disk/volume |
| Vercel / Netlify | ❌ **ข้อมูลหาย** | ไฟล์ระบบชั่วคราว — ต้องแก้โค้ดใช้ DB ภายนอกก่อน (บอกได้ถ้าต้องการ) |
| Shared hosting ทั่วไป (PHP) | ❌ ไม่ได้ | ต้องรัน Node.js ได้ |

และ **กล้อง/ไมค์ต้องใช้ HTTPS** — ทุกวิธีต้องมีใบรับรอง (Certbot ฟรี)

---

## วิธี A — VPS ของตัวเอง (แนะนำ)

สมมติเซิร์ฟเวอร์เป็น Ubuntu + มีสิทธิ์ root

### 1) ชี้ DNS
ที่ผู้ให้บริการโดเมน uarea.in เพิ่ม **A record**:
```
appstock  →  IP ของเซิร์ฟเวอร์
```

### 2) ติดตั้ง Node.js 22 + PM2
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm i -g pm2
```

### 3) ดึงโค้ด + build + รัน
```bash
sudo mkdir -p /var/www/appstock.uarea.in
sudo chown $USER /var/www/appstock.uarea.in
git clone https://github.com/ProAke/StockWay-dashboard.git /var/www/appstock.uarea.in
cd /var/www/appstock.uarea.in
bash deploy/deploy.sh
```

### 4) ตั้ง Nginx + HTTPS
```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo cp deploy/nginx-appstock.conf /etc/nginx/sites-available/appstock.uarea.in
sudo ln -s /etc/nginx/sites-available/appstock.uarea.in /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d appstock.uarea.in   # ได้ HTTPS อัตโนมัติ
```

### 5) ทดสอบ
เปิด `https://appstock.uarea.in` → พูด `"กล่อง 1 มีอะไร"` ต้องตอบได้
อัปเดตครั้งต่อไป: `cd /var/www/appstock.uarea.in && bash deploy/deploy.sh`

---

## วิธี B — Docker (บน VPS หรือเครื่องไหนก็ได้)

```bash
git clone https://github.com/ProAke/StockWay-dashboard.git
cd StockWay-dashboard
docker build -t stockway .
docker run -d --name stockway --restart unless-stopped \
  -p 3000:3000 -v stockway-data:/app/.data \
  -e NUXT_PUBLIC_PUBLIC_APP_URL=https://appstock.uarea.in \
  stockway
```
แล้วตั้ง Nginx + Certbot เหมือนวิธี A ข้อ 4 (ชี้ proxy ไป `127.0.0.1:3000`)

---

## วิธี C — Cloud ที่มีดิสก์ถาวร (Render / Railway / Fly.io)

1. สร้างโปรเจกต์ → เลือก repo `ProAke/StockWay-dashboard`
2. Build command: `npm ci --legacy-peer-deps && npm run build`
3. Start command: `npm start`
4. เพิ่ม **persistent disk/volume** ชี้ไปที่ `.data` (สำคัญ!)
5. ตั้ง env `NUXT_PUBLIC_PUBLIC_APP_URL=https://appstock.uarea.in`
6. ผูกโดเมน `appstock.uarea.in` ในหน้า settings (ทำตามคู่มือของแต่ละเจ้า)

---

## วิธี D — โฮสติ้ง Plesk (เช่าโฮส)

> Plesk รองรับ Node.js app ในตัว (Plesk Obsidian) — **แต่บางแผน shared hosting ไม่เปิดฟีเจอร์นี้**
> เช็กก่อน: เข้า Plesk → **เว็บไซต์และร้านค้า** → เลือกโดเมน → หาเมนู **Node.js**
> - เจอเมนู Node.js → ทำตามขั้นตอนด้านล่างได้เลย
> - ไม่เจอ → แผนไม่รองรับ ต้องถามผู้ให้บริการเปิดให้ หรือย้ายไป VPS (Plesk บน VPS รองรับเต็มรูปแบบ)

### 1) สร้างโดเมนย่อย appstock
Plesk → โดเมน `uarea.in` → **เพิ่มโดเมนย่อย** → ชื่อโฮสต์ `appstock`
(Plesk จะสร้าง DNS ให้อัตโนมัติถ้าใช้ nameserver ของผู้ให้บริการโฮส)

### 2) อัปโหลดโค้ด
- วิธีง่ายสุด: **GitHub → โค้ด → Download ZIP** แล้วอัปโหลดแตกไฟล์ลงโฟลเดอร์ของโดเมนย่อย
  (หรือใช้ Git ใน Plesk clone `https://github.com/ProAke/StockWay-dashboard.git`)
- ต้องมีไฟล์เหล่านี้ในโฟลเดอร์: `package.json`, `package-lock.json`, โฟลเดอร์ `server/`, `pages/`, ฯลฯ

### 3) สร้าง Node.js app
Plesk → โดเมนย่อย `appstock.uarea.in` → **Node.js** → ตั้งค่า:

| ช่อง | ค่า |
|---|---|
| Node.js version | **22.x** |
| Document root | โฟลเดอร์ของโดเมนย่อย (ค่าเริ่มต้น) |
| Startup file | `.output/server/index.mjs` |
| Application mode | **production** |
| Environment variables | `NUXT_PUBLIC_PUBLIC_APP_URL=https://appstock.uarea.in` |

### 4) ติดตั้ง + build (ทำครั้งเดียวก่อน Start)
ผ่าน SSH (ถ้ามีสิทธิ์) หรือเครื่องมือ npm ใน Plesk:
```bash
cd <โฟลเดอร์โดเมนย่อย>
npm ci --legacy-peer-deps
npm run build
```

### 5) Start แอป + เปิด HTTPS
- กด **Start** (หรือ Restart) ในหน้า Node.js ของ Plesk
- เปิด **Let's Encrypt** (Plesk → ความปลอดภัย → Let's Encrypt → เลือกโดเมนย่อย) — กล้อง/ไมค์ต้องใช้ HTTPS
- ทดสอบเปิด `https://appstock.uarea.in`

### หมายเหตุ Plesk
- Plesk จะกำหนด PORT ให้แอปเอง — Nuxt อ่านค่า PORT อัตโนมัติ **ไม่ต้องแก้โค้ด**
- โฟลเดอร์ `.data` อยู่ใน document root เขียนได้ปกติ → **ข้อมูลไม่หาย** ✅
- อัปเดตโค้ดครั้งต่อไป: อัปโหลดไฟล์ใหม่ → `npm ci --legacy-peer-deps && npm run build` → **Restart** ใน Plesk
- ถ้าโฮสติ้งจำกัด CPU/RAM มาก แอปอาจช้า — ดูวิธี A/B/C แทน

---

## ตรวจสอบหลัง deploy

- [ ] เปิด `https://appstock.uarea.in` ได้
- [ ] พูด `"เก็บหมอนไว้กล่อง 1"` → ตอบว่าเก็บแล้ว
- [ ] รีเฟรชหน้า → ของยังอยู่ (ข้อมูลไม่หาย)
- [ ] เปิดกล้องได้ (ต้องเป็น https)
- [ ] หน้า `/install` สร้าง QR ตรงโดเมนจริง

## สำรองข้อมูล

ไฟล์ข้อมูลคือ `.data/stockway.json` — คัดลอกเก็บไว้เป็นระยะก็พอ
(หรือ `git` ไม่ได้เก็บไฟล์นี้โดยตั้งใจ — อยู่ใน `.gitignore` แล้ว)
