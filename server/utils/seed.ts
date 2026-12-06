// ─────────────────────────────────────────────────────────────
// L0 Sync — ข้อมูลตัวอย่างสำหรับสาธิต (seed ครั้งแรกที่รัน)
// ครอบคลุม 3 สภาพแวดล้อม: บ้าน / ออฟฟิศ / คลังสินค้า
// ─────────────────────────────────────────────────────────────
import type { StockItem } from '#shared/types'

const DAY = 86_400_000
const now = Date.now()
const iso = (daysAgo: number) => new Date(now - daysAgo * DAY).toISOString()
const isoDate = (daysFromNow: number) => new Date(now + daysFromNow * DAY).toISOString().slice(0, 10)

/** รูปตัวอย่างแบบ SVG (emoji บนพื้นหลังสี) — ไม่ต้องพึ่งไฟล์รูปภายนอก */
function seedPhoto(emoji: string, color: string): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='400' height='300' fill='${color}'/><text x='50%' y='58%' font-size='120' text-anchor='middle'>${emoji}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

function item(partial: Partial<StockItem> & { name: string; category: string; location: StockItem['location'] }): StockItem {
  const createdAt = partial.createdAt ?? iso(0)
  const loc = partial.location
  return {
    id: partial.id ?? `it_seed_${Math.random().toString(36).slice(2, 8)}`,
    name: partial.name,
    category: partial.category,
    photo: partial.photo ?? seedPhoto('📦', '#1e293b'),
    quantity: partial.quantity ?? 1,
    unit: partial.unit ?? 'ชิ้น',
    location: loc,
    history: partial.history ?? [{ location: loc, at: createdAt, note: 'รับเข้าคลัง (ถ่ายรูป)', by: 'vision-brain' }],
    createdAt,
    expiryDate: partial.expiryDate ?? null,
    tags: partial.tags ?? [],
    synapses: [
      { rel: 'stored_at', to: `${loc.warehouse} / ${loc.zone} / ${loc.shelf} / ${loc.box}` },
      { rel: 'in_box', to: loc.box },
      { rel: 'in_zone', to: loc.zone },
      { rel: 'same_category', to: partial.category },
    ],
    identifiedBy: partial.identifiedBy ?? 'vision-brain',
    confidence: partial.confidence ?? 0.9,
    notes: partial.notes ?? '',
  }
}

export function seedData() {
  const items: StockItem[] = [
    // ── บ้าน ──────────────────────────────────────────────
    item({
      name: 'ข้าวสาร 5 กก.', category: 'อาหารแห้ง/กระป๋อง', quantity: 3, unit: 'ถุง',
      photo: seedPhoto('🍚', '#334155'), createdAt: iso(2), expiryDate: isoDate(300),
      location: { warehouse: 'บ้าน', zone: 'ครัว', shelf: 'ชั้น 1', box: 'กล่องอาหาร' },
      tags: ['ข้าว', 'อาหาร'],
    }),
    item({
      name: 'ไข่ไก่ เบอร์ 0', category: 'อาหารสด', quantity: 30, unit: 'ฟอง',
      photo: seedPhoto('🥚', '#3f3f46'), createdAt: iso(4), expiryDate: isoDate(3),
      location: { warehouse: 'บ้าน', zone: 'ครัว', shelf: 'ตู้เย็น', box: 'กล่องไข่' },
      tags: ['ไข่', 'อาหารสด'],
    }),
    item({
      name: 'นมสด 200 มล.', category: 'เครื่องดื่ม', quantity: 12, unit: 'กล่อง',
      photo: seedPhoto('🥛', '#1e3a5f'), createdAt: iso(6), expiryDate: isoDate(1),
      location: { warehouse: 'บ้าน', zone: 'ครัว', shelf: 'ตู้เย็น', box: 'กล่องนม' },
      tags: ['นม', 'เครื่องดื่ม'],
    }),
    item({
      name: 'มาม่า รสหมูสับ', category: 'อาหารแห้ง/กระป๋อง', quantity: 20, unit: 'ซอง',
      photo: seedPhoto('🍜', '#7f1d1d'), createdAt: iso(45), expiryDate: isoDate(320),
      location: { warehouse: 'บ้าน', zone: 'ครัว', shelf: 'ชั้น 2', box: 'กล่องบะหมี่' },
      tags: ['บะหมี่', 'อาหาร'],
    }),
    item({
      name: 'ผ้าขนหนู', category: 'เครื่องใช้ในบ้าน', quantity: 6, unit: 'ผืน',
      photo: seedPhoto('🧺', '#14532d'), createdAt: iso(120),
      location: { warehouse: 'บ้าน', zone: 'ห้องน้ำ', shelf: 'ชั้น 1', box: 'กล่องผ้า' },
      tags: ['ผ้า', 'เครื่องใช้'],
      history: [
        { location: { warehouse: 'บ้าน', zone: 'ห้องน้ำ', shelf: 'ชั้น 1', box: 'กล่องผ้า' }, at: iso(120), note: 'รับเข้าคลัง (ถ่ายรูป)', by: 'vision-brain' },
        { location: { warehouse: 'บ้าน', zone: 'ห้องนอน', shelf: 'ตู้เสื้อผ้า', box: 'กล่องผ้า' }, at: iso(30), note: 'ย้ายไปห้องนอน', by: 'user' },
        { location: { warehouse: 'บ้าน', zone: 'ห้องน้ำ', shelf: 'ชั้น 1', box: 'กล่องผ้า' }, at: iso(5), note: 'ย้ายกลับมาห้องน้ำ', by: 'user' },
      ],
    }),
    item({
      name: 'โยเกิร์ต รสผลไม้', category: 'อาหารสด', quantity: 4, unit: 'ถ้วย',
      photo: seedPhoto('🍦', '#713f12'), createdAt: iso(5), expiryDate: isoDate(-2),
      location: { warehouse: 'บ้าน', zone: 'ครัว', shelf: 'ตู้เย็น', box: 'กล่องโยเกิร์ต' },
      tags: ['โยเกิร์ต', 'อาหารสด'],
    }),

    // ── ออฟฟิศ ────────────────────────────────────────────
    item({
      name: 'แฟ้มเอกสารสัญญา', category: 'เอกสาร', quantity: 8, unit: 'แฟ้ม',
      photo: seedPhoto('📁', '#7f1d1d'), createdAt: iso(200),
      location: { warehouse: 'ออฟฟิศ', zone: 'ห้องเอกสาร', shelf: 'ตู้ A', box: 'กล่องเอกสาร 1' },
      tags: ['เอกสาร', 'สัญญา'],
    }),
    item({
      name: 'กล่องกระดาษ A4', category: 'อุปกรณ์สำนักงาน', quantity: 5, unit: 'กล่อง',
      photo: seedPhoto('📄', '#713f12'), createdAt: iso(60),
      location: { warehouse: 'ออฟฟิศ', zone: 'ห้องเก็บของ', shelf: 'ชั้น 3', box: 'กล่องกระดาษ' },
      tags: ['กระดาษ', 'สำนักงาน'],
    }),
    item({
      name: 'หูฟังบลูทูธ', category: 'อิเล็กทรอนิกส์', quantity: 2, unit: 'ชิ้น',
      photo: seedPhoto('🎧', '#1e293b'), createdAt: iso(15),
      location: { warehouse: 'ออฟฟิศ', zone: 'โต๊ะทำงาน', shelf: 'ลิ้นชัก 1', box: 'กล่องอิเล็กทรอนิกส์' },
      tags: ['หูฟัง', 'อิเล็กทรอนิกส์'],
      history: [
        { location: { warehouse: 'ออฟฟิศ', zone: 'โต๊ะทำงาน', shelf: 'ลิ้นชัก 1', box: 'กล่องอิเล็กทรอนิกส์' }, at: iso(15), note: 'รับเข้าคลัง (ถ่ายรูป)', by: 'vision-brain' },
        { location: { warehouse: 'ออฟฟิศ', zone: 'ห้องประชุม', shelf: 'ชั้น 1', box: 'กล่องอุปกรณ์' }, at: iso(3), note: 'ยืมไปห้องประชุม', by: 'user' },
      ],
    }),

    // ── คลังสินค้า ─────────────────────────────────────────
    item({
      name: 'น้ำดื่ม 1.5 ลิตร', category: 'เครื่องดื่ม', quantity: 48, unit: 'ขวด',
      photo: seedPhoto('💧', '#0c4a6e'), createdAt: iso(10), expiryDate: isoDate(110),
      location: { warehouse: 'คลังสินค้า', zone: 'โซน A', shelf: 'แถว 1', box: 'พาเลท A-01' },
      tags: ['น้ำ', 'เครื่องดื่ม'],
    }),
    item({
      name: 'สายชาร์จ USB-C', category: 'อิเล็กทรอนิกส์', quantity: 25, unit: 'เส้น',
      photo: seedPhoto('🔌', '#27272a'), createdAt: iso(90),
      location: { warehouse: 'คลังสินค้า', zone: 'โซน B', shelf: 'แถว 3', box: 'กล่อง B-12' },
      tags: ['สายชาร์จ', 'อิเล็กทรอนิกส์'],
    }),
    item({
      name: 'เสื้อโปโล', category: 'เสื้อผ้า', quantity: 40, unit: 'ตัว',
      photo: seedPhoto('👕', '#14532d'), createdAt: iso(300),
      location: { warehouse: 'คลังสินค้า', zone: 'โซน C', shelf: 'แถว 2', box: 'กล่อง C-07' },
      tags: ['เสื้อ', 'เสื้อผ้า'],
    }),
    item({
      name: 'แก้วน้ำพลาสติก', category: 'เครื่องใช้ในบ้าน', quantity: 100, unit: 'ใบ',
      photo: seedPhoto('🥤', '#155e75'), createdAt: iso(500),
      location: { warehouse: 'คลังสินค้า', zone: 'โซน A', shelf: 'แถว 5', box: 'กล่อง A-22' },
      tags: ['แก้ว', 'เครื่องใช้'],
    }),
    item({
      name: 'อาหารแช่แข็ง (ไก่)', category: 'อาหารแช่แข็ง', quantity: 15, unit: 'กก.',
      photo: seedPhoto('🍗', '#3b0764'), createdAt: iso(20), expiryDate: isoDate(70),
      location: { warehouse: 'คลังสินค้า', zone: 'ห้องเย็น', shelf: 'ตู้ F1', box: 'กล่อง F-03' },
      tags: ['ไก่', 'แช่แข็ง'],
    }),
  ]

  return {
    items,
    activity: [
      { id: 'act_seed_1', at: iso(0), brain: 'diamond', text: 'สมองเพชรตื่นขึ้น — พร้อมดูแลคลังทั้ง 3 แห่ง', itemId: undefined },
      { id: 'act_seed_2', at: iso(0), brain: 'vision', text: 'Vision Brain พร้อมรับรูปถ่ายจากกล้อง', itemId: undefined },
      { id: 'act_seed_3', at: iso(0), brain: 'freshness', text: 'Freshness Brain เริ่มคำนวณความสดทุกวินาที', itemId: undefined },
    ],
    seededAt: new Date().toISOString(),
  }
}
