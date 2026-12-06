// สถานะของความสด/เก่า — ใช้ร่วมทั้ง client และ server
import type { ItemStatus } from '#shared/types'

export const STATUS_META: Record<ItemStatus, { label: string; color: string; icon: string }> = {
  fresh: { label: 'ใหม่', color: '#34d399', icon: '✨' },
  aging: { label: 'เริ่มเก่า', color: '#fbbf24', icon: '🟡' },
  stale: { label: 'เก่า', color: '#fb923c', icon: '🟠' },
  expiring: { label: 'ใกล้หมดอายุ', color: '#f87171', icon: '⏰' },
  expired: { label: 'หมดอายุแล้ว', color: '#ef4444', icon: '🚫' },
}
