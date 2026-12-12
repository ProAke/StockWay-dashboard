// ─────────────────────────────────────────────────────────────
// 🗣️ Language Brain — สมองภาษา (Natural Language Understanding)
// เข้าใจภาษาไทยธรรมชาติ: "เสื้อแดงอยู่ในกล่อง 3" → เก็บของให้เลย
// "ย้ายมาม่าไปกล่อง 5" → ย้ายให้ · "กล่อง 3 มีอะไร" → ตอบ
// ไม่ต้องกรอกฟอร์ม — พูดหรือพิมพ์ประโยคเดียวจบ
// ─────────────────────────────────────────────────────────────
import type { ItemLocation, StockItem } from '#shared/types'
import { CATEGORY_SHELF_LIFE } from './freshness'
import { createItem, deleteItem, getItem, listItems, logActivity, uid, updateItem } from './store'

const DAY = 86_400_000

// ── หมวดหมู่ที่รู้จัก (เรียงจากเจาะจง → กว้าง) ──────────────
const CATEGORY_WORDS: { words: string[]; category: string }[] = [
  { words: ['อาหารแช่แข็ง', 'แช่แข็ง', 'แช่เย็น', 'ไอศกรีม'], category: 'อาหารแช่แข็ง' },
  { words: ['อาหารสด', 'ผัก', 'ผลไม้', 'เนื้อ', 'ไก่', 'หมู', 'ปลา', 'ไข่', 'นม', 'โยเกิร์ต'], category: 'อาหารสด' },
  { words: ['อาหารแห้ง', 'กระป๋อง', 'บะหมี่', 'มาม่า', 'ข้าวสาร', 'เส้น', 'ซอส', 'น้ำปลา', 'น้ำตาล', 'กาแฟ'], category: 'อาหารแห้ง/กระป๋อง' },
  { words: ['เครื่องดื่ม', 'น้ำดื่ม', 'น้ำอัดลม', 'น้ำผลไม้', 'เบียร์', 'ชา', 'น้ำ'], category: 'เครื่องดื่ม' },
  { words: ['อิเล็กทรอนิกส์', 'หูฟัง', 'สายชาร์จ', 'ปลั๊ก', 'พาวเวอร์แบงก์', 'โทรศัพท์', 'แท็บเล็ต', 'โน้ตบุ๊ก', 'คอมพิวเตอร์', 'เมาส์', 'คีย์บอร์ด', 'อะแดปเตอร์'], category: 'อิเล็กทรอนิกส์' },
  { words: ['เสื้อผ้า', 'เสื้อ', 'กางเกง', 'กระโปรง', 'ถุงเท้า', 'ผ้าขนหนู', 'ผ้า', 'หมวก', 'รองเท้า'], category: 'เสื้อผ้า' },
  { words: ['เครื่องใช้', 'แก้ว', 'จาน', 'ชาม', 'หม้อ', 'กระทะ', 'ของเล่น', 'นาฬิกา', 'โคมไฟ'], category: 'เครื่องใช้ในบ้าน' },
  { words: ['เอกสาร', 'แฟ้ม', 'สัญญา', 'กระดาษ', 'สมุด', 'ใบเสร็จ'], category: 'เอกสาร' },
  { words: ['สำนักงาน', 'ปากกา', 'ดินสอ', 'คลิป', 'สก็อตเทป', 'ซอง'], category: 'อุปกรณ์สำนักงาน' },
]

// ── คำใบ้สี (ช่วยเดาชื่อของ) ────────────────────────────────
const COLOR_WORDS = ['แดง', 'น้ำเงิน', 'ฟ้า', 'เขียว', 'เหลือง', 'ดำ', 'ขาว', 'ส้ม', 'ชมพู', 'ม่วง', 'เทา', 'น้ำตาล', 'ทอง', 'เงิน']

// คำหยุดที่ไม่ใช่ชื่อของ
const STOP_WORDS = [
  'ใส่', 'ใส่ไว้', 'อยู่ใน', 'อยู่', 'ไว้', 'ที่', 'ใน', 'บน', 'กล่อง', 'หีบ', 'ตู้', 'ชั้น', 'ลิ้นชัก',
  'บ้าน', 'ครัว', 'ห้อง', 'โซน', 'คลัง', 'ออฟฟิศ', 'โรงรถ', 'ใต้', 'ข้าง', 'ใหม่', 'นี้', 'นั้น', 'ด้วย', 'ให้',
  'ไป', 'มา', 'แล้ว', 'ครับ', 'ค่ะ', 'นะ', 'จ้า', 'เอา', 'อัน', 'ชิ้น', 'ของ', 'ตัว', 'และ', 'กับ',
]

const NUMBER_WORDS: Record<string, number> = {
  'หนึ่ง': 1, 'นึง': 1, 'สอง': 2, 'สาม': 3, 'สี่': 4, 'ห้า': 5, 'หก': 6, 'เจ็ด': 7, 'แปด': 8, 'เก้า': 9, 'สิบ': 10,
  'ยี่สิบ': 20, 'สามสิบ': 30, 'ห้าสิบ': 50, 'หนึ่งร้อย': 100, 'ร้อย': 100,
}

export function parseNumber(text: string): number | null {
  const arabic = text.match(/(\d+)/)
  if (arabic) return Number(arabic[1])
  for (const [word, n] of Object.entries(NUMBER_WORDS)) {
    if (text.includes(word)) return n
  }
  return null
}

function clean(text: string): string {
  return text
    .replace(/[!?.,;:"'()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** ดึงตำแหน่งจากประโยค: "กล่อง 3" / "ชั้น 2" / "ครัว" / "ชั้นล่าง" */
export function parseLocation(text: string): Partial<ItemLocation> {
  const t = clean(text)
  const loc: Partial<ItemLocation> = {}

  // กล่อง N / กล่องชื่อ
  const boxNum = t.match(/(?:ใน)?(?:กล่อง|หีบ|ลัง|box)\s*(?:ที่\s*)?(\d+)/i)
  if (boxNum) loc.box = `กล่อง ${boxNum[1]}`
  else {
    const boxNamed = t.match(/(?:กล่อง|หีบ|ลัง)\s*([^\s,]+)/)
    const BAD_BOX = [
      'อะไร', 'อะไรบ้าง', 'ไหน', 'นี้', 'นั้น', 'ทั้งหมด', 'บ้าง', 'มี', 'อยู่', 'ไป',
      'หมดอายุ', 'เมื่อไหร่', 'เมื่อไร', 'วันที่', 'วันไหน', 'ของ', 'ด้วย', 'หน่อย',
    ]
    if (boxNamed && boxNamed[1] && !/^\d+$/.test(boxNamed[1]) && !BAD_BOX.includes(boxNamed[1])) {
      loc.box = `กล่อง ${boxNamed[1]}`
    }
  }

  // ชั้น
  const shelfNum = t.match(/ชั้น\s*(\d+)/)
  if (shelfNum) loc.shelf = `ชั้น ${shelfNum[1]}`
  else if (/(ชั้นบน|บนสุด|ชั้นสูง)/.test(t)) loc.shelf = 'ชั้นบน'
  else if (/(ชั้นล่าง|ล่างสุด|ใต้)/.test(t)) loc.shelf = 'ชั้นล่าง'
  else if (/ตู้/.test(t)) loc.shelf = 'ในตู้'
  else if (/ลิ้นชัก/.test(t)) loc.shelf = 'ลิ้นชัก'

  // โซน / ห้อง
  const zoneMap: { re: RegExp; zone: string }[] = [
    { re: /ครัว|ห้องครัว/, zone: 'ครัว' },
    { re: /ห้องนอน/, zone: 'ห้องนอน' },
    { re: /ห้องน้ำ/, zone: 'ห้องน้ำ' },
    { re: /ห้องนั่งเล่น|นั่งเล่น/, zone: 'ห้องนั่งเล่น' },
    { re: /ห้องเก็บของ|ห้องเก็บ/, zone: 'ห้องเก็บของ' },
    { re: /โรงรถ|车库/, zone: 'โรงรถ' },
    { re: /ออฟฟิศ|สำนักงาน/, zone: 'สำนักงาน' },
    { re: /ระเบียง/, zone: 'ระเบียง' },
  ]
  for (const { re, zone } of zoneMap) {
    if (re.test(t)) {
      loc.zone = zone
      break
    }
  }

  // สถานที่ (บ้าน / ออฟฟิศ / คลัง)
  if (/คลังสินค้า|โกดัง|warehouse/.test(t)) loc.warehouse = 'คลังสินค้า'
  else if (/ออฟฟิศ|office/.test(t)) loc.warehouse = 'ออฟฟิศ'
  else if (/บ้าน|home/.test(t)) loc.warehouse = 'บ้าน'

  return loc
}

function guessCategory(text: string): { category: string; unit: string } {
  const t = text.toLowerCase()
  for (const { words, category } of CATEGORY_WORDS) {
    if (words.some((w) => t.includes(w))) {
      const unitMap: Record<string, string> = {
        'อาหารแห้ง/กระป๋อง': 'ห่อ',
        'อาหารสด': 'ชิ้น',
        'อาหารแช่แข็ง': 'ชิ้น',
        'เครื่องดื่ม': 'ขวด',
        'อิเล็กทรอนิกส์': 'ชิ้น',
        'เสื้อผ้า': 'ตัว',
        'เครื่องใช้ในบ้าน': 'ชิ้น',
        'เอกสาร': 'แฟ้ม',
        'อุปกรณ์สำนักงาน': 'ชิ้น',
      }
      return { category, unit: unitMap[category] ?? 'ชิ้น' }
    }
  }
  return { category: 'อื่นๆ', unit: 'ชิ้น' }
}

/** ดึงชื่อของจากประโยค โดยตัดคำสั่ง/ตำแหน่ง/จำนวนออก */
export function extractItemName(text: string): string {
  let t = clean(text)

  // ตัดคำสั่งนำหน้า
  t = t.replace(/^(ช่วย)?(?:เก็บ|ใส่|บันทึก|เพิ่ม|วาง|เอา|หยิบ)?(?:ของ|อัน)?(?:ไว้|เข้า)?(?:ด้วย)?\s*/, '')
  // ตัดตำแหน่งท้ายประโยค
  t = t.replace(/(?:ไว้|อยู่|อยู่ใน|ใส่|ไป)?\s*(?:ใน|ที่|บน)?\s*(?:กล่อง|หีบ|ลัง|ตู้|ชั้น|ลิ้นชัก|ครัว|ห้อง\S*|โซน\S*|คลัง\S*|บ้าน|ออฟฟิศ).*$/, '')
  // ตัดจำนวน
  t = t.replace(/\s*(?:จำนวน|ทั้งหมด)?\s*\d+\s*(?:ชิ้น|อัน|ตัว|ใบ|กล่อง|ขวด|ห่อ|ซอง|ถุง|ฟอง|แพ็ก|โหล|กก\.?|ลิตร)?$/g, '')
  t = t.replace(/\s*\d+\s*(?:ชิ้น|อัน|ตัว|ใบ|กล่อง|ขวด|ห่อ|ซอง|ถุง|ฟอง|แพ็ก|โหล)/g, ' ')
  // ตัดวันที่
  t = t.replace(/\d{1,2}\s*[\/\-.]\s*\d{1,2}\s*[\/\-.]\s*\d{2,4}/g, ' ')
  t = t.replace(/(?:หมดอายุ|exp)\s*[^\s]*/g, ' ')
  // ตัดคำถาม/จำนวนที่เหลือ
  t = t.replace(/(?:เมื่อไหร่|เมื่อไร|วันไหน|เท่าไหร่|เหลือกี่วัน|กี่ชิ้น|กี่อัน|กี่ตัว|กี่กล่อง|มีกี่)/g, ' ')
  // ตัดคำลงท้าย
  t = t.replace(/(ครับ|ค่ะ|นะ|จ้า|ด้วย|ให้หน่อย|หน่อย|ที|อยู่ไหน|อยู่ที่ไหน|อะ)\s*$/g, '')

  const words = t.split(' ').filter((w) => w && !STOP_WORDS.includes(w))
  const name = words.join(' ').trim()
  return name || ''
}

/** เดาวันหมดอายุจากคำพูด: "หมดอายุ 20/12/2569" หรือ "หมดปีหน้า" */
export function parseExpiry(text: string): string | null {
  // dd/mm/yyyy หรือ dd/mm/yy และรองรับ พ.ศ.
  const m = text.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{2,4})/)
  if (m) {
    let year = Number(m[3])
    if (year > 2400) year -= 543 // พ.ศ. → ค.ศ.
    else if (year < 100) year += 2000
    const iso = `${year}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`
    const d = new Date(iso)
    if (!Number.isNaN(d.getTime())) return iso
  }
  // "อีก N วัน"
  const days = text.match(/อีก\s*(\d+)\s*วัน/)
  if (days) return new Date(Date.now() + Number(days[1]) * DAY).toISOString().slice(0, 10)
  // "เดือนหน้า" / "ปีหน้า" / "สัปดาห์หน้า"
  if (/ปีหน้า/.test(text)) return new Date(Date.now() + 365 * DAY).toISOString().slice(0, 10)
  if (/เดือนหน้า/.test(text)) return new Date(Date.now() + 30 * DAY).toISOString().slice(0, 10)
  if (/สัปดาห์หน้า|อาทิตย์หน้า/.test(text)) return new Date(Date.now() + 7 * DAY).toISOString().slice(0, 10)
  if (/พรุ่งนี้/.test(text)) return new Date(Date.now() + DAY).toISOString().slice(0, 10)
  return null
}

// ── ประเภทคำสั่งที่สมองเข้าใจ ──────────────────────────────
export type Intent = 'add' | 'move' | 'find' | 'box' | 'list' | 'count' | 'expiring' | 'ask' | 'delete'

export interface ParsedCommand {
  intent: Intent
  name: string
  location: Partial<ItemLocation>
  quantity: number
  expiryDate: string | null
  tags: string[]
  raw: string
  confidence: number
}

export function parseCommand(rawInput: string): ParsedCommand {
  const raw = (rawInput ?? '').trim()
  const t = clean(raw)
  const base: ParsedCommand = {
    intent: 'ask',
    name: '',
    location: {},
    quantity: 1,
    expiryDate: null,
    tags: [],
    raw,
    confidence: 0.5,
  }

  if (!t) return base

  const location = parseLocation(t)
  const expiryDate = parseExpiry(t)

  // 🔧 ตัดตัวเลขที่เป็นตำแหน่ง/วันที่ออกก่อน แล้วค่อยหาจำนวน
  let qtyText = t
    .replace(/\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2}/g, ' ')      // 2026-12-25
    .replace(/\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}/g, ' ')     // 25/12/69
    .replace(/(?:กล่อง|หีบ|ลัง)\s*\d+/g, ' ')                    // กล่อง 3
    .replace(/ชั้น\s*\d+/g, ' ')                                // ชั้น 2
    .replace(/(?:โซน|แถว|ลิ้นชัก)\s*\d+/g, ' ')                 // โซน 1
    .replace(/อีก\s*\d+\s*วัน/g, ' ')                           // อีก 5 วัน
    .replace(/\d+\s*(?:วัน|เดือน|ปี)/g, ' ')                     // 5 วัน
  // จำนวนจะนับเฉพาะเมื่อมีคำบอกจำนวน หรือตัวเลขที่เหลืออยู่
  const quantity = parseNumber(qtyText) ?? 1

  // ── คำสั่งลบ ──
  if (/(ลบ|ทิ้ง|เอาออก|ไม่มีแล้ว|หมดแล้ว)/.test(t)) {
    return { ...base, intent: 'delete', name: extractItemName(t), confidence: 0.85 }
  }

  // ── "ย้ายกล่อง 8 ไปชั้น 3" = ย้ายทุกอย่างในกล่อง ──
  const moveBox = /(?:ย้าย|เอา)\s*(?:กล่อง|หีบ|ลัง)\s*(\d+|[ก-๙a-z]+)\s*(?:ไป|ไปที่|ขึ้น|ลง)\s*(.+)/.exec(t)
  if (moveBox) {
    return {
      ...base,
      intent: 'move',
      name: `@box:กล่อง ${moveBox[1]}`,
      location: parseLocation(t.slice(t.indexOf(moveBox[2]!))),
      confidence: 0.85,
    }
  }

  // ── คำสั่งย้าย ──
  const moveMatch =
    t.match(/ย้าย\s*(.+?)\s*(?:ไป|ไปที่|เข้า|เข้าที่|ไปอยู่)\s*(.+)/) ||
    t.match(/(?:เอา|พา)\s*(.+?)\s*ไป\s*(?:ไว้|ที่|อยู่)?\s*(.+)/)
  if (moveMatch) {
    return {
      ...base,
      intent: 'move',
      name: extractItemName(moveMatch[1]!),
      location: parseLocation(moveMatch[2]!),
      confidence: 0.9,
    }
  }

  // ── ถามจำนวนกล่องทั้งหมด (ต้องเช็กก่อน box) ──
  if (/(มี)?กี่กล่อง|จำนวนกล่อง|กล่องทั้งหมด/.test(t)) {
    return { ...base, intent: 'count', confidence: 0.9 }
  }

  // ── ถ้ามีวันหมดอายุชัดเจน + กริยาเก็บ/ใส่ → add ──
  const hasExpiryDate = /\d{1,2}\s*[\/\-.]\s*\d{1,2}\s*[\/\-.]\s*\d{2,4}/.test(t)
  const hasAddVerb = /(เก็บ|ใส่|เพิ่ม|บันทึก|วาง)/.test(t)
  if (hasExpiryDate && hasAddVerb) {
    const nm = extractItemName(t)
    if (nm) {
      const tags: string[] = []
      for (const c of COLOR_WORDS) if (t.includes(c)) tags.push(c)
      return {
        ...base,
        intent: 'add',
        name: nm,
        location,
        quantity: Math.max(1, quantity),
        expiryDate,
        tags,
        confidence: 0.9,
      }
    }
  }

  // ── ถามเรื่องวันหมดอายุ (ก่อน add เสมอ) ──
  if (/(หมดอายุ|expir)/.test(t) && /(เมื่อไหร่|เมื่อไร|วันไหน|เท่าไหร่|เหลือ|ใกล้)/.test(t)) {
    return { ...base, intent: 'expiring', name: extractItemName(t), confidence: 0.9 }
  }
  if (/(อะไร|ตัวไหน|อันไหน)?\s*(ใกล้)?หมดอายุ/.test(t) && !/\d{1,2}[\/\-.]\d{1,2}/.test(t)) {
    return { ...base, intent: 'expiring', name: extractItemName(t), confidence: 0.9 }
  }

  // ── ถามว่ากล่องมีอะไร (ต้องมีเลข/ชื่อกล่องจริง) ──
  const boxHasWhat =
    /(?:กล่อง|หีบ|ลัง)\s*(?:ที่\s*)?(\d+|[ก-๙a-z]+)\s*(?:มีอะไร|มีของอะไร|อะไรบ้าง|มีอะไรบ้าง|มีอะไรอยู่)/.exec(t) ||
    /(?:มีอะไร|มีอะไรบ้าง|มีของอะไร)\s*(?:ใน|อยู่ใน|ที่)\s*(?:กล่อง|หีบ|ลัง)\s*(\d+|[ก-๙a-z]+)?/.exec(t)
  if (boxHasWhat) {
    const token = boxHasWhat[1]
    const loc: Partial<ItemLocation> = { ...location }
    if (token && /^\d+$/.test(token)) loc.box = `กล่อง ${token}`
    else if (token && !['มีอะไร', 'อะไรบ้าง', 'ใน', 'ที่'].includes(token)) loc.box = `กล่อง ${token}`
    return { ...base, intent: 'box', location: loc, confidence: 0.9 }
  }
  if (/(อะไรบ้าง|มีอะไร)\s*(?:ใน|อยู่ใน)\s*(?:กล่อง|หีบ|ลัง)/.test(t)) {
    return { ...base, intent: 'box', location: parseLocation(t.replace(/^.*?(?:ใน|อยู่ใน)\s*/, '')), confidence: 0.85 }
  }

  // ── ถามหาของ ──
  const findMatch = t.match(/(.+?)\s*(?:อยู่ที่ไหน|อยู่ไหน|อยู่ที่|อยู่กล่องไหน|อยู่ตรงไหน|อยู่คลังไหน)/)
  if (findMatch) {
    return { ...base, intent: 'find', name: extractItemName(findMatch[1]!), confidence: 0.9 }
  }
  if (/(?:หา|ตามหา|อยู่ไหน)\s*(.+)/.test(t)) {
    const m = t.match(/(?:หา|ตามหา)\s*(.+)/)
    if (m) return { ...base, intent: 'find', name: extractItemName(m[1]!), confidence: 0.8 }
  }

  // ── ถามของหมดอายุ ──
  if (/หมดอายุ|expir/.test(t)) {
    return { ...base, intent: 'expiring', confidence: 0.9 }
  }

  // ── ถามจำนวน ──
  if (/(กี่ชิ้น|กี่อัน|กี่กล่อง|กี่ตัว|มีกี่|นับ|จำนวน|เท่าไหร่)/.test(t)) {
    return { ...base, intent: 'count', name: extractItemName(t.replace(/(?:กี่ชิ้น|กี่อัน|กี่กล่อง|กี่ตัว|มีกี่|นับ|จำนวน|เท่าไหร่)/g, ' ')), location, confidence: 0.85 }
  }

  // ── ดูรายการทั้งหมด / ถามกว้าง ๆ ──
  if (/(ทั้งหมด|ทุกอย่าง|รายการ|ในคลังมีอะไร|มีอะไรบ้าง|มีอะไรใน|มีกล่องอะไร|สรุป|ภาพรวม)/.test(t)) {
    return { ...base, intent: 'list', location, confidence: 0.8 }
  }

  // ── เพิ่มของ (ค่าเริ่มต้น) ──
  const name = extractItemName(t)
  if (name) {
    const tags: string[] = []
    for (const c of COLOR_WORDS) if (t.includes(c)) tags.push(c)
    return {
      ...base,
      intent: 'add',
      name,
      location,
      quantity: Math.max(1, quantity),
      expiryDate,
      tags,
      confidence: name.length >= 2 ? 0.8 : 0.6,
    }
  }

  return base
}

// ─────────────────────────────────────────────────────────────
// 🧠 Conversation Brain — ลงมือทำตามคำสั่ง + ตอบเป็นภาษาคน
// ─────────────────────────────────────────────────────────────
import { toView } from './freshness'

export interface ConverseResult {
  intent: Intent
  message: string // คำตอบที่เป็นภาษาธรรมชาติ
  items?: ReturnType<typeof toView>[]
  item?: ReturnType<typeof toView>
  created?: ReturnType<typeof toView>
  moved?: ReturnType<typeof toView>
  location?: Partial<ItemLocation>
  needLocation?: boolean
  chips?: { label: string; value: string }[] // ปุ่มลัดให้กดต่อ
}

const DEFAULT_LOCATION: ItemLocation = { warehouse: 'บ้าน', zone: 'ห้องเก็บของ', shelf: 'ชั้น 1', box: 'กล่อง 1' }

/** หาเจ้าของคำตอบ: ชื่อของที่พูดถึง (ตรงตัวก่อน แล้วค่อยค้นแบบหลวม) */
function findItemsByName(name: string, items: StockItem[]): StockItem[] {
  const n = name.toLowerCase().trim()
  if (!n) return []
  const exact = items.filter((i) => i.name.toLowerCase() === n)
  if (exact.length) return exact
  const contains = items.filter((i) => i.name.toLowerCase().includes(n) || n.includes(i.name.toLowerCase()))
  if (contains.length) return contains
  // ค้นจาก tags / notes
  return items.filter(
    (i) =>
      i.tags.some((t) => t.toLowerCase().includes(n) || n.includes(t.toLowerCase())) ||
      i.notes.toLowerCase().includes(n)
  )
}

function locLabel(loc: ItemLocation | Partial<ItemLocation>): string {
  const parts = [loc.warehouse, loc.zone, loc.shelf, loc.box].filter(Boolean)
  return parts.join(' › ')
}

export function converse(input: string, opts: { photo?: string } = {}): ConverseResult {
  const cmd = parseCommand(input)
  const items = listItems()
  const photo = opts.photo ?? ''

  switch (cmd.intent) {
    // ── ถามว่ากล่องมีอะไร ──────────────────────────────
    case 'box': {
      const boxName = cmd.location.box
      if (!boxName) {
        return {
          intent: 'box',
          message: 'อยากรู้กล่องไหนครับ? บอกเลขกล่อง เช่น “กล่อง 3 มีอะไร”',
          chips: currentBoxes(items).slice(0, 6).map((b) => ({ label: b, value: `${b} มีอะไร` })),
        }
      }
      const inBox = items.filter((i) => i.location.box === boxName)
      if (!inBox.length) {
        return {
          intent: 'box',
          message: `ยังไม่มีอะไรใน ${boxName} เลยครับ — อยากใส่ของอะไรลงไป บอกได้เลย`,
          chips: [
            { label: '➕ ใส่ของเข้าถล่องนี้', value: `ใส่ กล่อง ${boxName.replace(/\D/g, '')}` },
            { label: '📦 ดูกล่องทั้งหมด', value: 'มีกล่องอะไรบ้าง' },
          ],
        }
      }
      const names = inBox.map((i) => `• ${i.name}${i.quantity > 1 ? ` (${i.quantity} ${i.unit})` : ''}`).join('\n')
      return {
        intent: 'box',
        message: `${boxName} มี ${inBox.length} รายการ:\n${names}`,
        items: inBox.map((i) => toView(i)),
        location: { box: boxName },
      }
    }

    // ── หาของว่าอยู่ไหน ─────────────────────────────────
    case 'find': {
      const found = findItemsByName(cmd.name, items)
      if (!found.length) {
        return {
          intent: 'find',
          message: `ยังไม่เจอ “${cmd.name}” ในคลังครับ — อยากบันทึกเพิ่มไหม?`,
          chips: [{ label: `➕ บันทึก ${cmd.name}`, value: `เก็บ ${cmd.name} ไว้กล่อง 1` }],
        }
      }
      const lines = found
        .slice(0, 5)
        .map((i) => {
          const v = toView(i)
          return `• ${i.name} → ${locLabel(i.location)} (ความสด ${v.freshness}%)`
        })
        .join('\n')
      return {
        intent: 'find',
        message: found.length === 1 ? `${found[0]!.name} อยู่ที่ ${locLabel(found[0]!.location)}` : `เจอ ${found.length} รายการ:\n${lines}`,
        items: found.map((i) => toView(i)),
      }
    }

    // ── ย้ายของ ─────────────────────────────────────────
    case 'move': {
      // ย้ายทุกอย่างในกล่อง: "ย้ายกล่อง 8 ไปชั้น 3"
      if (cmd.name.startsWith('@box:')) {
        const srcBox = cmd.name.slice(5)
        const inBox = items.filter((i) => i.location.box === srcBox)
        if (!inBox.length) {
          return { intent: 'move', message: `ใน ${srcBox} ยังไม่มีของครับ` }
        }
        if (!cmd.location.shelf && !cmd.location.zone && !cmd.location.box) {
          return {
            intent: 'move',
            message: `จะย้าย ${srcBox} ไปไหนครับ? เช่น “ย้าย${srcBox}ไปชั้น 3”`,
          }
        }
        let last: StockItem | undefined
        for (const item of inBox) {
          const to: ItemLocation = {
            warehouse: cmd.location.warehouse ?? item.location.warehouse,
            zone: cmd.location.zone ?? item.location.zone,
            shelf: cmd.location.shelf ?? item.location.shelf,
            box: cmd.location.box ?? item.location.box,
          }
          last = updateItem(item.id, {
            location: to,
            history: [
              ...item.history,
              { location: to, at: new Date().toISOString(), note: `ย้ายทั้งกล่องจาก ${srcBox}`, by: 'language-brain' },
            ],
          })
        }
        logActivity('location', `ย้ายทั้ง ${srcBox} (${inBox.length} รายการ) → ${locLabel(last!.location)}`)
        return {
          intent: 'move',
          message: `ย้ายทั้ง ${srcBox} (${inBox.length} รายการ) ไป ${locLabel(last!.location)} แล้วครับ ✓`,
          moved: toView(last!),
          items: inBox.map((i) => toView(i)),
        }
      }

      const found = findItemsByName(cmd.name, items)
      if (!found.length) {
        return {
          intent: 'move',
          message: `ไม่เจอ “${cmd.name}” ครับ — บอกชื่อให้ตรงกว่านี้ หรือบันทึกก่อน`,
        }
      }
      if (!cmd.location.box && !cmd.location.zone && !cmd.location.shelf) {
        return {
          intent: 'move',
          message: `จะย้าย ${found[0]!.name} ไปไหนครับ? บอกกล่องปลายทาง เช่น “ย้าย${found[0]!.name}ไปกล่อง 5”`,
          chips: currentBoxes(items).slice(0, 6).map((b) => ({ label: `➡️ ${b}`, value: `ย้าย ${cmd.name} ไป${b}` })),
        }
      }
      // อัปเดตทุกชิ้นที่เจอ (สูงสุด 5)
      let last: StockItem | undefined
      for (const item of found.slice(0, 5)) {
        const to: ItemLocation = {
          warehouse: cmd.location.warehouse ?? item.location.warehouse,
          zone: cmd.location.zone ?? item.location.zone,
          shelf: cmd.location.shelf ?? item.location.shelf,
          box: cmd.location.box ?? item.location.box,
        }
        last = updateItem(item.id, {
          location: to,
          history: [
            ...item.history,
            { location: to, at: new Date().toISOString(), note: 'ย้ายด้วยคำสั่งเสียง', by: 'language-brain' },
          ],
          synapses: [
            { rel: 'stored_at', to: locLabel(to) },
            { rel: 'in_box', to: to.box },
            ...item.synapses.filter((s) => !['stored_at', 'in_box'].includes(s.rel)),
          ],
        })
        logActivity('memory', `ย้าย "${item.name}" → ${locLabel(to)} (สั่งด้วยภาษา)`, item.id)
      }
      logActivity('diamond', `Language Brain: "${cmd.raw}" → ย้าย ${found.length} รายการ`)
      return {
        intent: 'move',
        message: `ย้าย ${found.map((f) => f.name).join(', ')} ไป ${locLabel(last!.location)} แล้วครับ ✓`,
        moved: last ? toView(last) : undefined,
        items: found.map((i) => toView(i)),
      }
    }

    // ── ลบของ ───────────────────────────────────────────
    case 'delete': {
      const found = findItemsByName(cmd.name, items)
      if (!found.length) {
        return { intent: 'delete', message: `ไม่เจอ “${cmd.name}” ครับ` }
      }
      if (found.length > 1) {
        return {
          intent: 'delete',
          message: `เจอ ${found.length} รายการที่ตรงกัน — จะลบอันไหนครับ?`,
          chips: found.slice(0, 5).map((i) => ({ label: `🗑 ${i.name}`, value: `ลบ ${i.name} ออกจากคลัง` })),
        }
      }
      const name = found[0]!.name
      deleteItem(found[0]!.id)
      logActivity('diamond', `ลบ "${name}" ตามคำสั่งภาษา`)
      return { intent: 'delete', message: `ลบ “${name}” ออกจากคลังแล้วครับ` }
    }

    // ── ของใกล้หมดอายุ ──────────────────────────────────
    case 'expiring': {
      // ถามเฉพาะของบางอย่าง: "ข้าวสารหมดอายุเมื่อไหร่"
      if (cmd.name) {
        const found = findItemsByName(cmd.name, items)
        if (found.length) {
          const lines = found
            .map((i) => {
              const v = toView(i)
              if (!i.expiryDate) return `• ${i.name} — ไม่มีวันหมดอายุ (ความสด ${v.freshness}%)`
              const when =
                v.daysToExpiry === null
                  ? ''
                  : v.daysToExpiry < 0
                    ? `หมดอายุแล้ว ${-v.daysToExpiry} วัน`
                    : `อีก ${v.daysToExpiry} วัน`
              return `• ${i.name} — ${when} (${i.expiryDate}) ที่ ${i.location.box}`
            })
            .join('\n')
          return { intent: 'expiring', message: lines, items: found.map((i) => toView(i)) }
        }
      }

      const soon = items
        .map((i) => toView(i))
        .filter((v) => v.status === 'expiring' || v.status === 'expired')
        .sort((a, b) => (a.daysToExpiry ?? 999) - (b.daysToExpiry ?? 999))
      if (!soon.length) {
        return { intent: 'expiring', message: 'ตอนนี้ไม่มีของใกล้หมดอายุเลยครับ 🎉', items: [] }
      }
      const lines = soon
        .slice(0, 6)
        .map((v) => `• ${v.name} — ${v.status === 'expired' ? 'หมดอายุแล้ว' : `อีก ${v.daysToExpiry} วัน`} (${v.location.box})`)
        .join('\n')
      return {
        intent: 'expiring',
        message: `มี ${soon.length} รายการที่ต้องจัดการ:\n${lines}`,
        items: soon,
        chips: [{ label: '📦 ดูในคลัง', value: 'ดูของทั้งหมด' }],
      }
    }

    // ── นับจำนวน ────────────────────────────────────────
    case 'count': {
      if (cmd.location.box) {
        const n = items.filter((i) => i.location.box === cmd.location.box).length
        return {
          intent: 'count',
          message: `${cmd.location.box} มี ${n} รายการครับ`,
          items: items.filter((i) => i.location.box === cmd.location.box).map((i) => toView(i)),
        }
      }
      if (cmd.name) {
        const found = findItemsByName(cmd.name, items)
        if (found.length) {
          const total = found.reduce((s, i) => s + i.quantity, 0)
          return {
            intent: 'count',
            message: `มี ${found[0]!.name} รวม ${total} ${found[0]!.unit} ใน ${found.length} ที่ครับ`,
            items: found.map((i) => toView(i)),
          }
        }
      }
      return {
        intent: 'count',
        message: `ตอนนี้คลังมีทั้งหมด ${items.length} รายการ · ${new Set(items.map((i) => i.location.box)).size} กล่อง`,
      }
    }

    // ── ดูรายการทั้งหมด ─────────────────────────────────
    case 'list': {
      const boxes = currentBoxes(items)
      return {
        intent: 'list',
        message:
          `คลังมี ${items.length} รายการ ใน ${boxes.length} กล่อง:\n` +
          boxes.slice(0, 10).map((b) => `• ${b} — ${items.filter((i) => i.location.box === b).length} รายการ`).join('\n'),
        items: items.map((i) => toView(i)),
        chips: boxes.slice(0, 4).map((b) => ({ label: `📦 ${b}`, value: `${b} มีอะไร` })),
      }
    }

    // ── เพิ่มของ (จากรูป + คำพูด) ────────────────────────
    case 'add': {
      const { category, unit } = guessCategory(cmd.raw)
      const loc: ItemLocation = {
        warehouse: cmd.location.warehouse ?? DEFAULT_LOCATION.warehouse,
        zone: cmd.location.zone ?? DEFAULT_LOCATION.zone,
        shelf: cmd.location.shelf ?? DEFAULT_LOCATION.shelf,
        box: cmd.location.box ?? DEFAULT_LOCATION.box,
      }
      // อาหาร → เดาวันหมดอายุจากอายุการเก็บของหมวด ถ้าไม่ได้บอกมา
      const expiry =
        cmd.expiryDate ??
        (category.includes('อาหาร') || category === 'เครื่องดื่ม'
          ? new Date(Date.now() + CATEGORY_SHELF_LIFE[category]! * DAY).toISOString().slice(0, 10)
          : null)

      const item: StockItem = {
        id: uid('it'),
        name: cmd.name || 'ของใหม่',
        category,
        photo,
        quantity: cmd.quantity,
        unit,
        location: loc,
        history: [{ location: loc, at: new Date().toISOString(), note: 'เพิ่มด้วยคำสั่งเสียง/พิมพ์', by: 'language-brain' }],
        createdAt: new Date().toISOString(),
        expiryDate: expiry,
        tags: cmd.tags,
        synapses: [
          { rel: 'stored_at', to: locLabel(loc) },
          { rel: 'in_box', to: loc.box },
          { rel: 'in_zone', to: loc.zone },
          { rel: 'same_category', to: category },
        ],
        identifiedBy: photo ? 'vision+language' : 'language-brain',
        confidence: cmd.confidence,
        notes: cmd.raw,
      }
      createItem(item)
      logActivity('vision', `รับ "${item.name}" เข้าคลังที่ ${locLabel(loc)} (สั่งด้วยภาษา)`, item.id)
      logActivity('location', `จดจำตำแหน่ง "${item.name}" → ${locLabel(loc)}`, item.id)

      const v = toView(item)
      return {
        intent: 'add',
        message:
          `เก็บ “${item.name}” ไว้ที่ ${locLabel(loc)} แล้วครับ ✓` +
          (item.quantity > 1 ? ` (${item.quantity} ${item.unit})` : '') +
          (expiry ? `\n⏰ หมดอายุ ${expiry}` : ''),
        created: v,
        items: [v],
      }
    }

    // ── คำถามทั่ว ๆ ไป → ให้ Diamond Brain ตอบ ──────────
    default: {
      if (!cmd.name) {
        return {
          intent: 'ask',
          message:
            'พูดกับผมได้เลยครับ เช่น\n• “เสื้อแดงอยู่ในกล่อง 3”\n• “กล่อง 5 มีอะไร”\n• “ย้ายมาม่าไปกล่อง 2”\n• “อะไรใกล้หมดอายุ”',
          chips: [
            { label: '📦 มีกล่องอะไรบ้าง', value: 'มีกล่องอะไรบ้าง' },
            { label: '⏰ อะไรใกล้หมดอายุ', value: 'อะไรใกล้หมดอายุ' },
          ],
        }
      }
      const found = findItemsByName(cmd.name, items)
      return {
        intent: 'ask',
        message: found.length
          ? `เจอ “${cmd.name}” ${found.length} รายการ — ถามว่า “${cmd.name} อยู่ไหน” ได้เลยครับ`
          : `ยังไม่มีข้อมูล “${cmd.name}” ครับ — บอกผมว่าเก็บไว้กล่องไหน แล้วผมจะบันทึกให้`,
        items: found.map((i) => toView(i)),
      }
    }
  }
}

/** รายชื่อกล่องที่มีอยู่ในคลัง เรียงตามเลขกล่อง */
export function currentBoxes(items: StockItem[]): string[] {
  const boxes = [...new Set(items.map((i) => i.location.box).filter(Boolean))]
  return boxes.sort((a, b) => {
    const na = Number(a.replace(/\D/g, ''))
    const nb = Number(b.replace(/\D/g, ''))
    if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb
    return a.localeCompare(b, 'th')
  })
}
