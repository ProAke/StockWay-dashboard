// การแจ้งเตือนบนมือถือ — Web Notifications + Badging API
// ใช้เตือนของใกล้หมดอายุ/หมดอายุแล้ว โดยทำงานได้แม้แอปอยู่ใน background (ผ่าน SW เมื่ออนุญาต)
import type { ItemView } from '#shared/types'

export function useNotify() {
  const permission = useState<NotificationPermission | 'unsupported'>('notify-permission', () => 'default')
  const supported = computed(() => import.meta.client && 'Notification' in window)

  if (import.meta.client) {
    if (!('Notification' in window)) permission.value = 'unsupported'
    else permission.value = Notification.permission
  }

  async function request() {
    if (!import.meta.client || !('Notification' in window)) return 'unsupported'
    const p = await Notification.requestPermission()
    permission.value = p
    return p
  }

  async function show(title: string, body: string, tag = 'stockway') {
    if (!import.meta.client || permission.value !== 'granted') return false
    try {
      const reg = await navigator.serviceWorker?.getRegistration()
      if (reg) {
        await reg.showNotification(title, {
          body,
          tag,
          icon: '/icons/icon-192.png',
          badge: '/icons/icon-96.png',
          data: { url: '/inventory?status=expiring' },
          vibrate: [100, 50, 100],
        } as NotificationOptions)
      } else {
        new Notification(title, { body, icon: '/icons/icon-192.png', tag })
      }
      return true
    } catch {
      return false
    }
  }

  /** เตือนของที่ใกล้หมดอายุ/หมดอายุแล้ว — เรียกครั้งเดียวต่อวัน */
  async function checkExpiring(items: ItemView[], opts: { force?: boolean } = {}) {
    if (!import.meta.client) return { shown: 0 }
    const today = new Date().toISOString().slice(0, 10)
    const lastKey = 'sw-notify-last'
    try {
      if (!opts.force && localStorage.getItem(lastKey) === today) return { shown: 0 }
    } catch {
      /* ignore */
    }

    const expired = items.filter((i) => i.status === 'expired')
    const soon = items.filter((i) => i.status === 'expiring' && i.daysToExpiry !== null && i.daysToExpiry >= 0)
    if (!expired.length && !soon.length) return { shown: 0 }

    // Badge บนไอคอนแอป (Android)
    try {
      if ('setAppBadge' in navigator) await (navigator as any).setAppBadge(expired.length + soon.length)
    } catch {
      /* ignore */
    }

    const lines: string[] = []
    if (expired.length) lines.push(`หมดอายุแล้ว ${expired.length} รายการ`)
    if (soon.length) {
      const first = soon.sort((a, b) => (a.daysToExpiry ?? 99) - (b.daysToExpiry ?? 99))[0]!
      lines.push(`ใกล้หมดอายุ ${soon.length} รายการ · ${first.name} อีก ${first.daysToExpiry} วัน`)
    }

    const ok = await show('⏰ StockWay — ต้องจัดการวันหมดอายุ', lines.join('\n'))
    try {
      if (ok) localStorage.setItem(lastKey, today)
    } catch {
      /* ignore */
    }
    return { shown: ok ? expired.length + soon.length : 0 }
  }

  async function clearBadge() {
    try {
      if ('clearAppBadge' in navigator) await (navigator as any).clearAppBadge()
    } catch {
      /* ignore */
    }
  }

  return { permission, supported, request, show, checkExpiring, clearBadge }
}
