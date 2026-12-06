// 💎 Diamond Brain — ถามสมองเพชรเกี่ยวกับคลัง
import { askDiamond } from '../../utils/brains'
import { logActivity } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const question = String(body.question ?? '')
  const result = askDiamond(question)
  logActivity('diamond', `ตอบคำถาม: "${question}" → ${result.answer}`)
  return { question, ...result }
})
