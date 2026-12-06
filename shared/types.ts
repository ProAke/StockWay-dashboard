// ─────────────────────────────────────────────────────────────
// StockWay — shared types (ใช้ร่วมกันทั้ง client และ server)
// ─────────────────────────────────────────────────────────────

export type ItemStatus = 'fresh' | 'aging' | 'stale' | 'expiring' | 'expired'

export interface ItemLocation {
  warehouse: string // คลัง / บ้าน / ออฟฟิศ
  zone: string      // โซน
  shelf: string     // ชั้น / แถว
  box: string       // กล่อง / หีบห่อ
}

export interface HistoryEntry {
  location: ItemLocation
  at: string // ISO datetime
  note: string
  by: string // 'vision-brain' | 'user' | 'system'
}

export type SynapseRel =
  | 'stored_at'
  | 'in_box'
  | 'in_zone'
  | 'moved_from'
  | 'expires_on'
  | 'related_to'
  | 'same_category'

export interface Synapse {
  rel: SynapseRel
  to: string
}

export interface StockItem {
  id: string
  name: string
  category: string
  photo: string // data URL หรือ path
  quantity: number
  unit: string
  location: ItemLocation
  history: HistoryEntry[]
  createdAt: string // ISO
  expiryDate: string | null // ISO date
  tags: string[]
  synapses: Synapse[]
  identifiedBy: string // สมองที่ระบุตัวตน
  confidence: number // 0–1
  notes: string
}

/** รายการที่สมองคำนวณค่าอนุพันธ์แล้ว (freshness / status) */
export interface ItemView extends StockItem {
  freshness: number // 0–100 (ใหม่ = 100)
  status: ItemStatus
  ageDays: number
  daysToExpiry: number | null
}

export interface ActivityEntry {
  id: string
  at: string
  brain: string // ชื่อสมองที่ทำกิจกรรม
  text: string
  itemId?: string
}

export interface BrainLobe {
  id: string
  label: string
  shortLabel: string
  emoji: string
  color: string
  role: string
  status: 'online' | 'idle' | 'standby'
  lastActive: string | null
  stat: string
}

export interface LocationTree {
  warehouse: string
  zones: Record<string, { shelves: Record<string, string[]> }>
}

export interface RecognizeDraft {
  name: string
  category: string
  quantity: number
  unit: string
  expiryDate: string | null
  tags: string[]
  confidence: number
  identifiedBy: string
  reason: string
}
