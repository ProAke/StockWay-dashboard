// ข้อมูลแอปสำหรับหน้าตั้งค่า (เวอร์ชัน + ความสามารถที่เซิร์ฟเวอร์รองรับ)
export default defineEventHandler(() => ({
  name: 'StockWay',
  version: '1.1.0',
  platform: 'PWA',
  brain: 'Diamond Multi-Brain (L0–L5)',
  lobes: 6,
  pwa: {
    manifest: '/manifest.webmanifest',
    serviceWorker: '/sw.js',
    offlineQueue: true,
  },
  serverTime: new Date().toISOString(),
}))
