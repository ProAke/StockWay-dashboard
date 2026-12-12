// PWA — ติดตั้งลงหน้าจอโฮม (Android/Chrome), ตรวจจับ standalone, สถานะออฟไลน์
export function usePwa() {
  const installPrompt = useState<{ prompt: () => Promise<void>; canInstall: boolean } | null>(
    'pwa-install-prompt',
    () => null
  )
  const installed = useState<boolean>('pwa-installed', () => false)
  const isIOS = useState<boolean>('pwa-is-ios', () => false)
  const isAndroid = useState<boolean>('pwa-is-android', () => false)
  const online = useState<boolean>('pwa-online', () => true)

  if (import.meta.client) {
    isIOS.value = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    isAndroid.value = /Android/i.test(navigator.userAgent)
    installed.value =
      window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
    online.value = navigator.onLine

    if (!(window as any).__swRegistered) {
      ;(window as any).__swRegistered = true
      // SW ต้องรันบน https หรือ localhost เท่านั้น
      const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname)
      if ('serviceWorker' in navigator && secure) {
        navigator.serviceWorker.register('/sw.js').catch(() => undefined)
      }
      window.addEventListener('online', () => (online.value = true))
      window.addEventListener('offline', () => (online.value = false))
      window.addEventListener('appinstalled', () => {
        installed.value = true
        installPrompt.value = null
      })
      window.addEventListener('beforeinstallprompt', (e: Event) => {
        e.preventDefault()
        const evt = e as any
        installPrompt.value = {
          canInstall: true,
          prompt: async () => {
            evt.prompt()
            const choice = await evt.userChoice
            if (choice?.outcome === 'accepted') installed.value = true
            installPrompt.value = null
          },
        }
      })
      window.matchMedia('(display-mode: standalone)').addEventListener?.('change', (e) => {
        installed.value = e.matches
      })
    }
  }

  async function install() {
    if (installPrompt.value?.canInstall) await installPrompt.value.prompt()
  }

  // ข้อมูลแอปที่แสดงในหน้าตั้งค่า
  const appInfo = {
    version: '1.1.0',
    brainVersion: 'Diamond Multi-Brain L0–L5',
    build: 'PWA / Android',
  }

  return { installPrompt, installed, isIOS, isAndroid, online, install, appInfo }
}
