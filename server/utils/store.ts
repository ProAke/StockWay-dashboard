// ─────────────────────────────────────────────────────────────
// L1 Vault — ที่เก็บข้อมูลคลัง (JSON file, zero-dependency)
// ทำงานได้ทุก OS ผ่าน Node.js เพียว ๆ ไม่ต้องพึ่ง DB ภายนอก
// ─────────────────────────────────────────────────────────────
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { ActivityEntry, StockItem } from '#shared/types'
import { seedData } from './seed'
import { toView } from './freshness'

const DATA_FILE = join(process.cwd(), '.data', 'stockway.json')

interface Db {
  items: StockItem[]
  activity: ActivityEntry[]
  seededAt: string
}

let db: Db | null = null

function load(): Db {
  if (db) return db
  if (existsSync(DATA_FILE)) {
    try {
      db = JSON.parse(readFileSync(DATA_FILE, 'utf-8')) as Db
      return db
    } catch {
      // ไฟล์เสีย → เริ่มใหม่จาก seed
    }
  }
  db = seedData()
  save()
  return db
}

function save() {
  if (!db) return
  mkdirSync(dirname(DATA_FILE), { recursive: true })
  const tmp = `${DATA_FILE}.tmp`
  writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf-8')
  renameSync(tmp, DATA_FILE) // atomic write
}

export function uid(prefix = 'it'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

// ── CRUD ──────────────────────────────────────────────────────
export function listItems(): StockItem[] {
  return load().items
}

export function getItem(id: string): StockItem | undefined {
  return load().items.find((i) => i.id === id)
}

export function createItem(item: StockItem): StockItem {
  const d = load()
  d.items.unshift(item)
  save()
  broadcast('item:created', { item: toView(item) })
  return item
}

export function updateItem(id: string, patch: Partial<StockItem>): StockItem | undefined {
  const d = load()
  const idx = d.items.findIndex((i) => i.id === id)
  if (idx < 0) return undefined
  d.items[idx] = { ...d.items[idx], ...patch }
  save()
  broadcast('item:updated', { item: toView(d.items[idx]!) })
  return d.items[idx]
}

export function deleteItem(id: string): boolean {
  const d = load()
  const idx = d.items.findIndex((i) => i.id === id)
  if (idx < 0) return false
  d.items.splice(idx, 1)
  save()
  broadcast('item:deleted', { id })
  return true
}

export function logActivity(brain: string, text: string, itemId?: string): ActivityEntry {
  const d = load()
  const entry: ActivityEntry = { id: uid('act'), at: new Date().toISOString(), brain, text, itemId }
  d.activity.unshift(entry)
  d.activity = d.activity.slice(0, 200)
  save()
  broadcast('activity', { entry })
  return entry
}

export function listActivity(limit = 50): ActivityEntry[] {
  return load().activity.slice(0, limit)
}

// ── SSE pub/sub (L3 Surface — real-time) ─────────────────────
type Listener = (msg: { type: string; data: unknown }) => void
const listeners = new Set<Listener>()

export function subscribe(fn: Listener): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function broadcast(type: string, data: unknown) {
  const msg = { type, data }
  for (const fn of listeners) {
    try {
      fn(msg)
    } catch {
      /* ignore */
    }
  }
}
