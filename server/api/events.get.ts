// L3 Surface — SSE stream สำหรับ real-time updates ทุกหน้า
import { subscribe } from '../utils/store'

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
  })

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    start(controller) {
      const send = (msg: { type: string; data: unknown }) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(msg)}\n\n`))
        } catch {
          /* client ปิดไปแล้ว */
        }
      }
      send({ type: 'hello', data: { at: new Date().toISOString() } })
      const off = subscribe(send)
      const ping = setInterval(() => send({ type: 'ping', data: { at: new Date().toISOString() } }), 25_000)
      event.node.req.on('close', () => {
        clearInterval(ping)
        off()
        try {
          controller.close()
        } catch {
          /* ignore */
        }
      })
    },
  })

  return sendStream(event, stream)
})
