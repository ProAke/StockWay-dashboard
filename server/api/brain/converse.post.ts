// 🗣️ Language Brain — พูด/พิมพ์ประโยคเดียว → สมองลงมือทำ + ตอบ
import { converse } from '../../utils/language'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const text = String(body?.text ?? '').trim()
  const photo = String(body?.photo ?? '')

  if (!text && !photo) {
    return { intent: 'ask', message: 'พูดหรือพิมพ์บอกผมได้เลยครับว่ามีอะไร อยู่ไหน' }
  }

  return converse(text, { photo })
})
