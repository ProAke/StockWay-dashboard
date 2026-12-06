import { moveItem } from '../../../utils/brains'
import { toView } from '../../../utils/freshness'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const body = await readBody(event)
  const to = body.to ?? body.location
  if (!to?.warehouse) throw createError({ statusCode: 400, statusMessage: 'ต้องระบุตำแหน่งปลายทาง' })

  const updated = moveItem(id, to, String(body.note ?? ''), 'user')
  if (!updated) throw createError({ statusCode: 404, statusMessage: 'ไม่พบรายการ' })
  return toView(updated)
})
