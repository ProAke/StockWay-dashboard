// ─────────────────────────────────────────────────────────────
// Diamond Multi-Brain — แกนกลางประสานสมองเฉพาะทาง (L5 Domain Shell)
// แนวเดียวกับ Brain Core (bcbrain / marketbrain): brain lobes + synapses
//
//  🧠 Diamond Brain (แกนกลาง) — ประสานงานทุกสมอง
//  👁 Vision Brain    — ระบุตัวตนของจากรูปถ่าย
//  📍 Location Brain  — จดจำตำแหน่ง (คลัง > โซน > ชั้น > กล่อง)
//  🌱 Freshness Brain — คำนวณความใหม่ % (ใหม่ = 100)
//  ⏰ Expiry Brain    — ติดตามวันหมดอายุของอาหาร
//  🧾 Memory Brain    — จดจำประวัติการเคลื่อนย้าย (เคยอยู่ไหน → ตอนนี้อยู่ไหน)
// ─────────────────────────────────────────────────────────────
import type {
  BrainLobe,
  HistoryEntry,
  ItemLocation,
  RecognizeDraft,
  StockItem,
  Synapse,
} from '#shared/types'
import { CATEGORIES, CATEGORY_SHELF_LIFE, freshnessOf } from './freshness'
import { getItem, listActivity, listItems, logActivity, uid, updateItem } from './store'

export const BRAIN_LOBES: Omit<BrainLobe, 'status' | 'lastActive' | 'stat'>[] = [
  { id: 'diamond', label: 'Diamond Brain — สมองเพชร (แกนกลาง)', shortLabel: 'สมองเพชร', emoji: '💎', color: '#a78bfa', role: 'ประสานงานทุกสมอง ตัดสินใจและตอบคำถามเกี่ยวกับคลัง' },
  { id: 'vision', label: 'Vision Brain — สมองตา', shortLabel: 'สมองตา', emoji: '👁️', color: '#38bdf8', role: 'มองรูปถ่ายแล้วระบุว่าของชิ้นนั้นคืออะไร หมวดไหน' },
  { id: 'location', label: 'Location Brain — สมองตำแหน่ง', shortLabel: 'สมองตำแหน่ง', emoji: '📍', color: '#4ade80', role: 'จดจำตำแหน่งแบบลำดับชั้น: คลัง > โซน > ชั้น > กล่อง' },
  { id: 'freshness', label: 'Freshness Brain — สมองความสด', shortLabel: 'สมองความสด', emoji: '🌱', color: '#34d399', role: 'คำนวณความใหม่เป็น % — ของใหม่ 100% ลดลงตามอายุและหมวดหมู่' },
  { id: 'expiry', label: 'Expiry Brain — สมองหมดอายุ', shortLabel: 'สมองหมดอายุ', emoji: '⏰', color: '#f87171', role: 'เฝ้าติดตามวันหมดอายุของอาหารและของที่เน่าเสียได้' },
  { id: 'memory', label: 'Memory Brain — สมองความจำ', shortLabel: 'สมองความจำ', emoji: '🧾', color: '#fbbf24', role: 'จดจำประวัติ: ของชิ้นนี้เคยอยู่ไหน ตอนนี้อยู่ไหน ย้ายกี่ครั้ง' },
]

export function brainStatus(): BrainLobe[] {
  const items = listItems()
  const activity = listActivity(200)
  const lastByBrain = (id: string) => activity.find((a) => a.brain === id)?.at ?? null
  const countByBrain = (id: string) => activity.filter((a) => a.brain === id).length

  const avgFreshness = items.length
    ? Math.round(items.reduce((s, i) => s + freshnessOf(i), 0) / items.length)
    : 0

  const stats: Record<string, string> = {
    diamond: `${items.length} รายการในความดูแล`,
    vision: `${countByBrain('vision')} ครั้งที่ระบุตัวตน`,
    location: `${new Set(items.map((i) => i.location.warehouse)).size} คลังที่จดจำ`,
    freshness: `เฉลี่ย ${avgFreshness}% — คำนวณทุกวินาที`,
    expiry: `${items.filter((i) => i.expiryDate).length} รายการมีวันหมดอายุ`,
    memory: `${items.reduce((s, i) => s + i.history.length, 0)} บันทึกการเคลื่อนย้าย`,
  }

  return BRAIN_LOBES.map((lobe) => ({
    ...lobe,
    status: 'online' as const,
    lastActive: lastByBrain(lobe.id),
    stat: stats[lobe.id] ?? '',
  }))
}

// ── 👁 Vision Brain ───────────────────────────────────────────
// ระบุตัวตนจากรูปถ่าย + สีเด่น + คำใบ้จากผู้ใช้
// ถ้าตั้งค่า NUXT_VISION_API_URL ไว้ จะส่งต่อไป AI ภายนอก (pluggable)
// ไม่ตั้งค่า = ใช้โหมดจำลอง (mock) เพื่อให้ระบบรันได้ทันทีทุก OS
const VISION_CATALOG: { name: string; category: string; unit: string; colors: string[]; tags: string[] }[] = [
  { name: 'ข้าวสาร 5 กก.', category: 'อาหารแห้ง/กระป๋อง', unit: 'ถุง', colors: ['white', 'yellow', 'cream'], tags: ['ข้าว', 'อาหาร', 'ถุง'] },
  { name: 'น้ำดื่ม 1.5 ลิตร', category: 'เครื่องดื่ม', unit: 'ขวด', colors: ['blue', 'cyan', 'clear'], tags: ['น้ำ', 'เครื่องดื่ม', 'ขวด'] },
  { name: 'มาม่า รสหมูสับ', category: 'อาหารแห้ง/กระป๋อง', unit: 'ซอง', colors: ['red', 'orange'], tags: ['บะหมี่', 'อาหาร'] },
  { name: 'ไข่ไก่ เบอร์ 0', category: 'อาหารสด', unit: 'ฟอง', colors: ['white', 'brown', 'cream'], tags: ['ไข่', 'อาหารสด'] },
  { name: 'นมสด 200 มล.', category: 'เครื่องดื่ม', unit: 'กล่อง', colors: ['white', 'blue'], tags: ['นม', 'เครื่องดื่ม'] },
  { name: 'หูฟังบลูทูธ', category: 'อิเล็กทรอนิกส์', unit: 'ชิ้น', colors: ['black', 'white', 'gray'], tags: ['หูฟัง', 'อิเล็กทรอนิกส์'] },
  { name: 'สายชาร์จ USB-C', category: 'อิเล็กทรอนิกส์', unit: 'เส้น', colors: ['black', 'white', 'red'], tags: ['สายชาร์จ', 'อิเล็กทรอนิกส์'] },
  { name: 'กล่องกระดาษ A4', category: 'อุปกรณ์สำนักงาน', unit: 'กล่อง', colors: ['brown', 'white'], tags: ['กล่อง', 'สำนักงาน'] },
  { name: 'เสื้อโปโล', category: 'เสื้อผ้า', unit: 'ตัว', colors: ['blue', 'white', 'black', 'green'], tags: ['เสื้อ', 'เสื้อผ้า'] },
  { name: 'แฟ้มเอกสาร', category: 'เอกสาร', unit: 'แฟ้ม', colors: ['red', 'blue', 'black', 'yellow'], tags: ['เอกสาร', 'แฟ้ม'] },
  { name: 'แก้วน้ำพลาสติก', category: 'เครื่องใช้ในบ้าน', unit: 'ใบ', colors: ['clear', 'blue', 'white'], tags: ['แก้ว', 'เครื่องใช้'] },
  { name: 'ผ้าขนหนู', category: 'เครื่องใช้ในบ้าน', unit: 'ผืน', colors: ['blue', 'pink', 'white', 'yellow'], tags: ['ผ้า', 'เครื่องใช้'] },
]

export async function recognize(input: {
  photo: string
  dominantColor?: string
  hint?: string
}): Promise<RecognizeDraft> {
  const color = (input.dominantColor ?? '').toLowerCase()
  const hint = (input.hint ?? '').toLowerCase()

  // 1) ถ้ามีคำใบ้ → จับคู่จากชื่อ/แท็กก่อน
  let match = hint
    ? VISION_CATALOG.find((c) => c.name.toLowerCase().includes(hint) || c.tags.some((t) => hint.includes(t)))
    : undefined

  // 2) ไม่มีคำใบ้ → จับคู่จากสีเด่น
  if (!match && color) {
    match = VISION_CATALOG.find((c) => c.colors.includes(color))
  }

  // 3) สุ่มจากแคตตาล็อก (โหมดจำลอง)
  if (!match) {
    match = VISION_CATALOG[Math.floor(Math.random() * VISION_CATALOG.length)]!
  }

  const confidence = hint && match.name.toLowerCase().includes(hint) ? 0.95 : color && match.colors.includes(color) ? 0.82 : 0.64

  // ของกิน → เสนอวันหมดอายุเริ่มต้นตามอายุการเก็บของหมวดหมู่
  const isFood = match.category.includes('อาหาร') || match.category === 'เครื่องดื่ม'
  const suggestedExpiry = isFood
    ? new Date(Date.now() + CATEGORY_SHELF_LIFE[match.category]! * 86_400_000).toISOString().slice(0, 10)
    : null

  const draft: RecognizeDraft = {
    name: match.name,
    category: match.category,
    quantity: 1,
    unit: match.unit,
    expiryDate: suggestedExpiry,
    tags: match.tags,
    confidence,
    identifiedBy: 'vision-brain',
    reason: hint
      ? `จับคู่จากคำใบ้ "${input.hint}"`
      : color
        ? `จับคู่จากสีเด่น ${color} ในรูปถ่าย`
        : 'โหมดจำลอง — สุ่มจากแคตตาล็อก (ตั้งค่า AI จริงเพื่อความแม่นยำ)',
  }

  logActivity('vision', `ระบุตัวตน: "${draft.name}" (${draft.category}) มั่นใจ ${Math.round(draft.confidence * 100)}% — ${draft.reason}`)
  return draft
}

// ── 📍 Location Brain + 🧾 Memory Brain ──────────────────────
export function moveItem(id: string, to: ItemLocation, note: string, by = 'user'): StockItem | undefined {
  const item = getItem(id)
  if (!item) return undefined

  const entry: HistoryEntry = { location: to, at: new Date().toISOString(), note: note || 'ย้ายตำแหน่ง', by }
  const synapses: Synapse[] = [
    { rel: 'stored_at', to: `${to.warehouse} / ${to.zone} / ${to.shelf} / ${to.box}` },
    { rel: 'in_box', to: to.box },
    { rel: 'in_zone', to: to.zone },
    { rel: 'moved_from', to: `${item.location.warehouse} / ${item.location.zone} / ${item.location.shelf} / ${item.location.box}` },
    ...item.synapses.filter((s) => !['stored_at', 'in_box', 'in_zone', 'moved_from'].includes(s.rel)),
  ]

  const updated = updateItem(id, {
    location: to,
    history: [...item.history, entry],
    synapses,
  })

  logActivity('memory', `ย้าย "${item.name}" จาก ${item.location.warehouse}/${item.location.box} → ${to.warehouse}/${to.box} (${note || 'ย้ายตำแหน่ง'})`, id)
  logActivity('location', `อัปเดตตำแหน่ง "${item.name}" → ${to.warehouse} > ${to.zone} > ${to.shelf} > ${to.box}`, id)
  return updated
}

// ── 💎 Diamond Brain (แกนกลาง) ───────────────────────────────
export function askDiamond(question: string): { answer: string; facts: string[] } {
  const items = listItems()
  const q = question.toLowerCase()
  const facts: string[] = []

  if (q.includes('หมดอายุ') || q.includes('expir')) {
    const soon = items.filter((i) => i.expiryDate && new Date(i.expiryDate).getTime() - Date.now() < 7 * 86_400_000)
    facts.push(...soon.map((i) => `"${i.name}" หมดอายุ ${i.expiryDate} ที่ ${i.location.warehouse}/${i.location.box}`))
    return { answer: soon.length ? `มี ${soon.length} รายการใกล้หมดอายุใน 7 วัน` : 'ไม่มีรายการใกล้หมดอายุ', facts }
  }
  if (q.includes('อยู่ไหน') || q.includes('where')) {
    facts.push(...items.map((i) => `"${i.name}" อยู่ที่ ${i.location.warehouse} > ${i.location.zone} > ${i.location.shelf} > ${i.location.box}`))
    return { answer: `คลังมี ${items.length} รายการ`, facts }
  }
  facts.push(`คลังมี ${items.length} รายการ`, `หมวดหมู่: ${[...new Set(items.map((i) => i.category))].join(', ')}`)
  return { answer: 'สรุปภาพรวมคลัง', facts }
}

export function newItemId(): string {
  return uid('it')
}
