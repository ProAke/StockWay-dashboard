// SSE real-time — เชื่อมต่อ /api/events และกระจาย event ทั่วแอป
// หมายเหตุ: listener เก็บเป็น module-level (ไม่ใช่ useState) เพราะฟังก์ชัน serialize ไม่ได้

export interface RealtimeMessage {
  type: string
  data: any
}

type Listener = (msg: RealtimeMessage) => void

const listeners = new Map<string, Listener[]>()
let es: EventSource | null = null
let started = false
let retryTimer: ReturnType<typeof setTimeout> | null = null
let connectedState: { value: boolean } | null = null
let lastMessageState: { value: RealtimeMessage | null } | null = null

function emit(msg: RealtimeMessage) {
  if (lastMessageState) lastMessageState.value = msg
  for (const fn of listeners.get(msg.type) ?? []) fn(msg)
  for (const fn of listeners.get('*') ?? []) fn(msg)
}

function connect() {
  if (typeof window === 'undefined') return
  es = new EventSource('/api/events')
  es.onopen = () => {
    if (connectedState) connectedState.value = true
  }
  es.onmessage = (e) => {
    try {
      emit(JSON.parse(e.data))
    } catch {
      /* ignore malformed frame */
    }
  }
  es.onerror = () => {
    if (connectedState) connectedState.value = false
    es?.close()
    retryTimer = setTimeout(connect, 3000)
  }
}

export function useRealtime() {
  const connected = useState<boolean>('realtime-connected', () => false)
  const lastMessage = useState<RealtimeMessage | null>('realtime-last', () => null)
  connectedState = connected
  lastMessageState = lastMessage

  function on(type: string, fn: Listener) {
    // SSR ไม่ต้องผูก listener (จะรั่วข้าม request)
    if (typeof window === 'undefined') return
    const list = listeners.get(type) ?? []
    if (!list.includes(fn)) list.push(fn)
    listeners.set(type, list)
  }

  function off(type: string, fn: Listener) {
    const list = listeners.get(type) ?? []
    listeners.set(type, list.filter((f) => f !== fn))
  }

  if (import.meta.client && !started) {
    started = true
    connect()
    if (import.meta.hot) {
      import.meta.hot.on('vite:beforeFullReload', () => {
        es?.close()
        started = false
        if (retryTimer) clearTimeout(retryTimer)
      })
    }
  }

  return { connected, lastMessage, on, off }
}
