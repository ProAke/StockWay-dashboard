// ─────────────────────────────────────────────────────────────
// Freshness Brain — คำนวณความใหม่/เก่าเป็น % (ใหม่ = 100%)
// ของใหม่เริ่มที่ 100% แล้วลดลงตามอายุและอายุการเก็บของหมวดหมู่
// ของกินที่มีวันหมดอายุ จะถูกคำนวณจากอายุการใช้งานจริงของชิ้นนั้น
// ─────────────────────────────────────────────────────────────
import type { ItemStatus, StockItem, ItemView } from '#shared/types'

/** อายุการเก็บโดยประมาณ (วัน) แยกตามหมวดหมู่ */
export const CATEGORY_SHELF_LIFE: Record<string, number> = {
  'อาหารสด': 7,
  'อาหารแช่แข็ง': 90,
  'อาหารแห้ง/กระป๋อง': 365,
  'เครื่องดื่ม': 120,
  'อิเล็กทรอนิกส์': 1825,
  'เครื่องใช้ในบ้าน': 3650,
  'เสื้อผ้า': 1095,
  'เอกสาร': 3650,
  'อุปกรณ์สำนักงาน': 1825,
  'อื่นๆ': 365,
}

export const CATEGORIES = Object.keys(CATEGORY_SHELF_LIFE)

const DAY = 86_400_000

export function shelfLifeOf(category: string): number {
  return CATEGORY_SHELF_LIFE[category] ?? CATEGORY_SHELF_LIFE['อื่นๆ']!
}

export function ageDaysOf(item: StockItem, now = Date.now()): number {
  return Math.max(0, Math.floor((now - new Date(item.createdAt).getTime()) / DAY))
}

export function daysToExpiryOf(item: StockItem, now = Date.now()): number | null {
  if (!item.expiryDate) return null
  return Math.ceil((new Date(item.expiryDate).getTime() - now) / DAY)
}

/**
 * ความสด 0–100:
 * - ไม่มีวันหมดอายุ → ลดตามอายุจริงเทียบกับอายุการเก็บของหมวดหมู่
 * - มีวันหมดอายุ → ลดตามสัดส่วนอายุการใช้งานของชิ้นนั้น (ใหม่=100, หมดอายุ=0)
 */
export function freshnessOf(item: StockItem, now = Date.now()): number {
  const age = ageDaysOf(item, now)
  const shelf = shelfLifeOf(item.category)
  let f = 100 - (age / shelf) * 100

  const dte = daysToExpiryOf(item, now)
  if (dte !== null && item.expiryDate) {
    const total = Math.max(1, Math.round((new Date(item.expiryDate).getTime() - new Date(item.createdAt).getTime()) / DAY))
    const byExpiry = (dte / total) * 100
    f = Math.min(f, byExpiry)
  }
  return Math.max(0, Math.min(100, Math.round(f)))
}

export function statusOf(item: StockItem, freshness: number, now = Date.now()): ItemStatus {
  const dte = daysToExpiryOf(item, now)
  if (dte !== null && dte < 0) return 'expired'
  if (dte !== null && dte <= 7) return 'expiring'
  if (freshness < 15) return 'expiring'
  if (freshness < 40) return 'stale'
  if (freshness < 70) return 'aging'
  return 'fresh'
}

/** เติมค่าอนุพันธ์ให้รายการ (freshness / status / age / วันหมดอายุ) */
export function toView(item: StockItem, now = Date.now()): ItemView {
  const freshness = freshnessOf(item, now)
  return {
    ...item,
    freshness,
    status: statusOf(item, freshness, now),
    ageDays: ageDaysOf(item, now),
    daysToExpiry: daysToExpiryOf(item, now),
  }
}

export const STATUS_META: Record<ItemStatus, { label: string; color: string }> = {
  fresh: { label: 'ใหม่', color: '#34d399' },
  aging: { label: 'เริ่มเก่า', color: '#fbbf24' },
  stale: { label: 'เก่า', color: '#fb923c' },
  expiring: { label: 'ใกล้หมดอายุ', color: '#f87171' },
  expired: { label: 'หมดอายุแล้ว', color: '#ef4444' },
}
