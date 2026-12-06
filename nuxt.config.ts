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
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'StockWay — ระบบจัดเก็บของทุกประเภทด้วยกล้องและ Diamond Multi-Brain' },
      ],
    },
  },
  runtimeConfig: {
    // L0 Sync / Vision Brain — ตั้งค่า AI จริงได้ผ่าน env (ว่าง = ใช้ Vision Brain จำลอง)
    visionApiUrl: '',
    visionApiKey: '',
    public: {},
  },
})
