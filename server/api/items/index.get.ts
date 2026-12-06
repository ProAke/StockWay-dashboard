import { listItems } from '../../utils/store'
import { searchItems } from '../../utils/vault'
import { toView } from '../../utils/freshness'

export default defineEventHandler((event) => {
  const q = getQuery(event)
  let items = listItems()

  if (q.q) items = searchItems(items, String(q.q))
  if (q.category) items = items.filter((i) => i.category === q.category)
  if (q.warehouse) items = items.filter((i) => i.location.warehouse === q.warehouse)
  if (q.status) {
    items = items.filter((i) => toView(i).status === q.status)
  }

  const views = items.map((i) => toView(i))
  if (q.sort === 'freshness') views.sort((a, b) => a.freshness - b.freshness)
  else if (q.sort === 'expiry') views.sort((a, b) => (a.daysToExpiry ?? 9999) - (b.daysToExpiry ?? 9999))
  else views.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  return { items: views, total: views.length }
})
