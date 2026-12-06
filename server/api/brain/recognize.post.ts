// 👁 Vision Brain — รับรูปถ่าย → ระบุตัวตนของ → คืนร่างรายการ (draft)
import { recognize } from '../../utils/brains'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const draft = await recognize({
    photo: String(body.photo ?? ''),
    dominantColor: body.dominantColor ? String(body.dominantColor) : undefined,
    hint: body.hint ? String(body.hint) : undefined,
  })
  return draft
})
