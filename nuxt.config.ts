// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: false },
  ssr: true,
  css: ['~/assets/css/main.css'],
  // ปิด app manifest: เลี่ยง dev pre-transform error `#app-manifest` และไม่จำเป็นสำหรับแอปนี้
  experimental: { appManifest: false },
  app: {
    head: {
      title: 'StockWay — คลังอัจฉริยะด้วยสมองเพชร',
      htmlAttrs: { lang: 'th' },
      meta: [
        { charset: 'utf-8' },
        {
          name: 'viewport',
          content: 'width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=5',
        },
        { name: 'description', content: 'StockWay — ระบบจัดเก็บของทุกประเภทด้วยกล้องและ Diamond Multi-Brain' },
        // PWA / มือถือ (vivo Y20, Android, iOS)
        { name: 'theme-color', content: '#0f141b' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
        { name: 'apple-mobile-web-app-title', content: 'StockWay' },
        { name: 'format-detection', content: 'telephone=no' },
      ],
      link: [
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/icons/apple-touch-icon.png' },
      ],
    },
  },
  runtimeConfig: {
    // L0 Sync / Vision Brain — ตั้งค่า AI จริงได้ผ่าน env (ว่าง = ใช้ Vision Brain จำลอง)
    visionApiUrl: '',
    visionApiKey: '',
    public: {
      // URL ที่มือถือใช้เปิด StockWay — ใช้สร้าง QR บนหน้า /install
      // ตั้งค่าผ่าน env: NUXT_PUBLIC_PUBLIC_APP_URL=https://stockway.example.com
      publicAppUrl: '',
    },
  },
})
