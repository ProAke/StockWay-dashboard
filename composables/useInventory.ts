// คลังของ — ดึงข้อมูล + อัปเดตแบบ real-time ผ่าน SSE
// + ออฟไลน์: เก็บสำเนาใน localStorage และเข้าคิวรายการที่สร้างตอนไม่มีเน็ต แล้วซิงก์เองเมื่อกลับมาออนไลน์
import type { ItemView, ItemLocation, ItemStatus, StockItem } from '#shared/types'

let bound = false
const CACHE_KEY = 'sw-items-cache'
const QUEUE_KEY = 'sw-offline-queue'
const CACHE_MAX = 120 // จำกัดจำนวนเพื่อไม่ให้ localStorage บวม (รูป data URL ใหญ่)

interface QueuedCreate {
  localId: string
  payload: Record<string, unknown>
  photo: string
  createdAt: string
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // localStorage เต็ม (รูปใหญ่) → ลดขนาดแคชแล้วลองใหม่
    try {
      const items = readJson<ItemView[]>(CACHE_KEY, []).slice(0, 20)
      localStorage.setItem(CACHE_KEY, JSON.stringify(items))
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* ยอมแพ้ */
    }
  }
}

// สูตรความสดเดียวกับ Freshness Brain (คำนวณฝั่ง client สำหรับรายการออฟไลน์)
const SHELF_LIFE: Record<string, number> = {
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
const DAY = 86_400_000

function deriveView(item: StockItem, now = Date.now()): ItemView {
  const ageDays = Math.max(0, Math.floor((now - new Date(item.createdAt).getTime()) / DAY))
  const shelf = SHELF_LIFE[item.category] ?? 365
  let freshness = 100 - (ageDays / shelf) * 100
  let daysToExpiry: number | null = null
  if (item.expiryDate) {
    daysToExpiry = Math.ceil((new Date(item.expiryDate).getTime() - now) / DAY)
    const total = Math.max(
      1,
      Math.round((new Date(item.expiryDate).getTime() - new Date(item.createdAt).getTime()) / DAY)
    )
    freshness = Math.min(freshness, (daysToExpiry / total) * 100)
  }
  freshness = Math.max(0, Math.min(100, Math.round(freshness)))

  let status: ItemStatus = 'fresh'
  if (daysToExpiry !== null && daysToExpiry < 0) status = 'expired'
  else if (daysToExpiry !== null && daysToExpiry <= 7) status = 'expiring'
  else if (freshness < 15) status = 'expiring'
  else if (freshness < 40) status = 'stale'
  else if (freshness < 70) status = 'aging'

  return { ...item, freshness, status, ageDays, daysToExpiry }
}

function offlineView(payload: Record<string, unknown>, localId: string, createdAt: string): ItemView {
  const loc = (payload.location as ItemLocation) ?? {
    warehouse: 'บ้าน',
    zone: 'ทั่วไป',
    shelf: 'ชั้น 1',
    box: 'กล่องทั่วไป',
  }
  const base = {
    id: localId,
    name: String(payload.name ?? 'ของใหม่'),
    category: String(payload.category ?? 'อื่นๆ'),
    photo: String(payload.photo ?? ''),
    quantity: Number(payload.quantity ?? 1),
    unit: String(payload.unit ?? 'ชิ้น'),
    location: loc,
    history: [{ location: loc, at: createdAt, note: 'บันทึกแบบออฟไลน์ (รอซิงก์)', by: 'offline' }],
    createdAt,
    expiryDate: (payload.expiryDate as string | null) ?? null,
    tags: Array.isArray(payload.tags) ? (payload.tags as string[]) : [],
    synapses: [
      { rel: 'stored_at' as const, to: `${loc.warehouse} / ${loc.zone} / ${loc.shelf} / ${loc.box}` },
      { rel: 'in_box' as const, to: loc.box },
    ],
    identifiedBy: String(payload.identifiedBy ?? 'offline'),
    confidence: Number(payload.confidence ?? 1),
    notes: String(payload.notes ?? ''),
  }
  return deriveView(base as StockItem)
}

export function useInventory() {
  const items = useState<ItemView[]>('inventory-items', () => [])
  const loaded = useState<boolean>('inventory-loaded', () => false)
  const pending = useState<QueuedCreate[]>('inventory-pending', () => [])
  const online = useState<boolean>('inventory-online', () => true)
  const { on } = useRealtime()

  function persistCache() {
    if (!import.meta.client) return
    writeJson(CACHE_KEY, items.value.slice(0, CACHE_MAX))
  }

  function loadCache() {
    if (!import.meta.client) return false
    const cached = readJson<ItemView[]>(CACHE_KEY, [])
    if (cached.length) {
      items.value = cached
      loaded.value = true
      return true
    }
    return false
  }

  async function refresh(params: Record<string, string> = {}) {
    const qs = new URLSearchParams(params).toString()
    try {
      const res = await $fetch<{ items: ItemView[] }>(`/api/items${qs ? `?${qs}` : ''}`)
      items.value = res.items
      loaded.value = true
      online.value = true
      persistCache()
      return res.items
    } catch (e) {
      online.value = false
      if (!loadCache()) throw e
      // ถ้ามีรายการรอซิงก์ ให้แสดงรวมไว้ด้วย
      const queued = readJson<QueuedCreate[]>(QUEUE_KEY, [])
      pending.value = queued
      for (const q of queued) {
        if (!items.value.some((i) => i.id === q.localId)) {
          items.value.unshift(offlineView(q.payload, q.localId, q.createdAt))
        }
      }
      return items.value
    }
  }

  /** ส่งรายการที่ค้างอยู่ในคิวขึ้นเซิร์ฟเวอร์ทีละรายการ */
  async function syncQueue() {
    if (!import.meta.client) return
    const queue = readJson<QueuedCreate[]>(QUEUE_KEY, [])
    if (!queue.length) return
    const remaining: QueuedCreate[] = []
    for (const q of queue) {
      try {
        const view = await $fetch<ItemView>('/api/items', { method: 'POST', body: q.payload })
        // แทนที่รายการชั่วคราวด้วยของจริงจากเซิร์ฟเวอร์
        const idx = items.value.findIndex((i) => i.id === q.localId)
        if (idx >= 0) items.value.splice(idx, 1)
        if (!items.value.some((i) => i.id === view.id)) items.value.unshift(view)
      } catch {
        remaining.push(q)
      }
    }
    pending.value = remaining
    writeJson(QUEUE_KEY, remaining)
    persistCache()
  }

  // อัปเดตสดเมื่อมี event จาก server (item:created / updated / deleted)
  if (import.meta.client && !bound) {
    bound = true
    on('item:created', ({ data }) => {
      const view = data.item as ItemView
      if (!items.value.some((i) => i.id === view.id)) items.value.unshift(view)
      persistCache()
    })
    on('item:updated', ({ data }) => {
      const idx = items.value.findIndex((i) => i.id === data.item.id)
      if (idx >= 0) items.value[idx] = data.item as ItemView
      persistCache()
    })
    on('item:deleted', ({ data }) => {
      items.value = items.value.filter((i) => i.id !== data.id)
      persistCache()
    })

    if (!(window as any).__invOnlineBound) {
      ;(window as any).__invOnlineBound = true
      window.addEventListener('online', async () => {
        online.value = true
        await syncQueue()
        refresh().catch(() => undefined)
      })
      window.addEventListener('offline', () => {
        online.value = false
      })
      // ซิงก์ค้างไว้ตอนเปิดแอป
      setTimeout(() => syncQueue().catch(() => undefined), 1500)
    }
  }

  async function create(payload: Record<string, unknown>) {
    const createdAt = new Date().toISOString()
    try {
      const view = await $fetch<ItemView>('/api/items', { method: 'POST', body: payload })
      if (!items.value.some((i) => i.id === view.id)) items.value.unshift(view)
      persistCache()
      return view
    } catch (e) {
      // ไม่มีเน็ต → เก็บเข้าคิว + แสดงทันที
      const localId = `local_${Date.now().toString(36)}`
      const queued: QueuedCreate = { localId, payload, photo: String(payload.photo ?? ''), createdAt }
      const queue = [...readJson<QueuedCreate[]>(QUEUE_KEY, []), queued]
      writeJson(QUEUE_KEY, queue)
      pending.value = queue
      const view = offlineView(payload, localId, createdAt)
      items.value.unshift(view)
      persistCache()
      return view
    }
  }

  async function move(id: string, to: ItemLocation, note: string) {
    const view = await $fetch<ItemView>(`/api/items/${id}/move`, { method: 'POST', body: { to, note } })
    const idx = items.value.findIndex((i) => i.id === id)
    if (idx >= 0) items.value[idx] = view
    persistCache()
    return view
  }

  async function remove(id: string) {
    await $fetch(`/api/items/${id}`, { method: 'DELETE' })
    items.value = items.value.filter((i) => i.id !== id)
    persistCache()
  }

  return { items, loaded, pending, online, refresh, create, move, remove, syncQueue }
}
