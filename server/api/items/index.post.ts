import { createItem, logActivity, uid } from '../../utils/store'
import { toView } from '../../utils/freshness'
import type { StockItem } from '#shared/types'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const now = new Date().toISOString()
  const loc = body.location ?? { warehouse: 'บ้าน', zone: 'ทั่วไป', shelf: 'ชั้น 1', box: 'กล่องทั่วไป' }

  const item: StockItem = {
    id: uid('it'),
    name: String(body.name ?? 'ของไม่มีชื่อ'),
    category: String(body.category ?? 'อื่นๆ'),
    photo: String(body.photo ?? ''),
    quantity: Number(body.quantity ?? 1),
    unit: String(body.unit ?? 'ชิ้น'),
    location: loc,
    history: [{ location: loc, at: now, note: 'รับเข้าคลัง (ถ่ายรูป)', by: body.identifiedBy ?? 'user' }],
    createdAt: now,
    expiryDate: body.expiryDate ?? null,
    tags: Array.isArray(body.tags) ? body.tags.map(String) : [],
    synapses: [
      { rel: 'stored_at', to: `${loc.warehouse} / ${loc.zone} / ${loc.shelf} / ${loc.box}` },
      { rel: 'in_box', to: loc.box },
      { rel: 'in_zone', to: loc.zone },
      { rel: 'same_category', to: String(body.category ?? 'อื่นๆ') },
    ],
    identifiedBy: String(body.identifiedBy ?? 'user'),
    confidence: Number(body.confidence ?? 1),
    notes: String(body.notes ?? ''),
  }

  createItem(item)
  logActivity('diamond', `รับของใหม่ "${item.name}" เข้าคลัง ${loc.warehouse} > ${loc.box}`, item.id)
  return toView(item)
})
