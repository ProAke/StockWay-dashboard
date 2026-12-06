// ─────────────────────────────────────────────────────────────
// L2 Retrieval — ค้นหาด้วย Thai-aware tokenization + weighted scoring
// (แนวเดียวกับ Brain Core: BM25-lite + Thai bigrams + alias boost)
// ─────────────────────────────────────────────────────────────
import type { StockItem } from '#shared/types'

/** ตัดคำไทยแบบ bigram (ไม่มีช่องว่างระหว่างคำ) + คำอังกฤษแยกตามช่องว่าง */
export function tokenize(text: string): string[] {
  const t = text.toLowerCase().trim()
  if (!t) return []
  const tokens = new Set<string>()
  for (const word of t.split(/\s+/)) {
    tokens.add(word)
    if (/[\u0E00-\u0E7F]/.test(word) && word.length > 2) {
      for (let i = 0; i < word.length - 1; i++) tokens.add(word.slice(i, i + 2))
    }
  }
  return [...tokens]
}

function fieldScore(tokens: string[], field: string, weight: number): number {
  const f = field.toLowerCase()
  let score = 0
  for (const tok of tokens) {
    if (f.includes(tok)) score += weight
  }
  return score
}

/** คะแนนความเกี่ยวข้องของรายการกับคำค้น (0 = ไม่เกี่ยว) */
export function scoreItem(item: StockItem, query: string): number {
  const tokens = tokenize(query)
  if (!tokens.length) return 1
  let score = 0
  score += fieldScore(tokens, item.name, 10)
  score += fieldScore(tokens, item.category, 6)
  score += fieldScore(tokens, item.tags.join(' '), 5)
  score += fieldScore(tokens, `${item.location.warehouse} ${item.location.zone} ${item.location.shelf} ${item.location.box}`, 4)
  score += fieldScore(tokens, item.notes, 2)
  return score
}

export function searchItems(items: StockItem[], query: string): StockItem[] {
  const q = query.trim()
  if (!q) return items
  return items
    .map((item) => ({ item, score: scoreItem(item, q) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item)
}
