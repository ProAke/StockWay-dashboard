import { getItem } from '../../utils/store'
import { toView } from '../../utils/freshness'

export default defineEventHandler((event) => {
  const id = getRouterParam(event, 'id')!
  const item = getItem(id)
  if (!item) throw createError({ statusCode: 404, statusMessage: 'ไม่พบรายการ' })
  return toView(item)
})
