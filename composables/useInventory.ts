// คลังของ — ดึงข้อมูล + อัปเดตแบบ real-time ผ่าน SSE
import type { ItemView, ItemLocation } from '#shared/types'

let bound = false

export function useInventory() {
  const items = useState<ItemView[]>('inventory-items', () => [])
  const loaded = useState<boolean>('inventory-loaded', () => false)
  const { on } = useRealtime()

  async function refresh(params: Record<string, string> = {}) {
    const qs = new URLSearchParams(params).toString()
    const res = await $fetch<{ items: ItemView[] }>(`/api/items${qs ? `?${qs}` : ''}`)
    items.value = res.items
    loaded.value = true
    return res.items
  }

  // อัปเดตสดเมื่อมี event จาก server (item:created / updated / deleted)
  // ผูกครั้งเดียวต่อแอป (module-level flag) เพื่อไม่ให้มี listener ซ้ำ
  if (import.meta.client && !bound) {
    bound = true
    on('item:created', ({ data }) => {
      const view = data.item as ItemView
      // ค่าอนุพันธ์ (freshness/status) คำนวณหลังบ้าน — ดึงรายการใหม่ถ้ากำลังแสดงอยู่
      if (!items.value.some((i) => i.id === view.id)) items.value.unshift(view)
    })
    on('item:updated', ({ data }) => {
      const idx = items.value.findIndex((i) => i.id === data.item.id)
      if (idx >= 0) items.value[idx] = data.item as ItemView
    })
    on('item:deleted', ({ data }) => {
      items.value = items.value.filter((i) => i.id !== data.id)
    })
  }

  async function create(payload: Record<string, unknown>) {
    const view = await $fetch<ItemView>('/api/items', { method: 'POST', body: payload })
    if (!items.value.some((i) => i.id === view.id)) items.value.unshift(view)
    return view
  }

  async function move(id: string, to: ItemLocation, note: string) {
    const view = await $fetch<ItemView>(`/api/items/${id}/move`, { method: 'POST', body: { to, note } })
    const idx = items.value.findIndex((i) => i.id === id)
    if (idx >= 0) items.value[idx] = view
    return view
  }

  async function remove(id: string) {
    await $fetch(`/api/items/${id}`, { method: 'DELETE' })
    items.value = items.value.filter((i) => i.id !== id)
  }

  return { items, loaded, refresh, create, move, remove }
}
