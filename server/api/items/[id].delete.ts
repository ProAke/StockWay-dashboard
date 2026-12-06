import { deleteItem, logActivity } from '../../utils/store'

export default defineEventHandler((event) => {
  const id = getRouterParam(event, 'id')!
  const ok = deleteItem(id)
  if (!ok) throw createError({ statusCode: 404, statusMessage: 'ไม่พบรายการ' })
  logActivity('diamond', `ลบรายการออกจากคลัง (${id})`)
  return { ok: true }
})
