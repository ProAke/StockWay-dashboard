import { updateItem } from '../../utils/store'
import { toView } from '../../utils/freshness'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const body = await readBody(event)
  const allowed = ['name', 'category', 'quantity', 'unit', 'expiryDate', 'tags', 'notes', 'photo']
  const patch: Record<string, unknown> = {}
  for (const k of allowed) if (body[k] !== undefined) patch[k] = body[k]

  const updated = updateItem(id, patch)
  if (!updated) throw createError({ statusCode: 404, statusMessage: 'ไม่พบรายการ' })
  return toView(updated)
})
