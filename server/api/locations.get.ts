// 📍 Location Brain — ต้นไม้ตำแหน่งทั้งหมดในคลัง
import { listItems } from '../utils/store'
import type { LocationTree } from '#shared/types'

export default defineEventHandler(() => {
  const tree: LocationTree[] = []
  const byWarehouse = new Map<string, LocationTree>()

  for (const item of listItems()) {
    const { warehouse, zone, shelf, box } = item.location
    if (!byWarehouse.has(warehouse)) byWarehouse.set(warehouse, { warehouse, zones: {} })
    const w = byWarehouse.get(warehouse)!
    w.zones[zone] ??= { shelves: {} }
    w.zones[zone]!.shelves[shelf] ??= []
    if (!w.zones[zone]!.shelves[shelf]!.includes(box)) w.zones[zone]!.shelves[shelf]!.push(box)
  }

  tree.push(...byWarehouse.values())
  return { locations: tree }
})
