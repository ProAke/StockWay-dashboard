<script setup lang="ts">
import type { ItemView } from '#shared/types'

useHead({
  title: 'StockWay — พูดแล้วจำ',
  meta: [{ name: 'description', content: 'ถ่ายรูป พูดว่าคืออะไร สมองเก็บเข้าคลังให้ทันที' }],
})

const { items, refresh, pending, online } = useInventory()

// โหลดผ่าน useAsyncData → SSR มีข้อมูลตั้งแต่เรนเดอร์แรก
const { data: ssrItems } = await useAsyncData('chat-items', () => $fetch<{ items: ItemView[] }>('/api/items'))
if (ssrItems.value?.items?.length && !items.value.length) items.value = ssrItems.value.items
const { listening, interim, supported: voiceSupported, error: voiceError, listen, stop } = useVoice()
const { connected } = useRealtime()

// ── สถานะหน้าจอ ────────────────────────────────────────────
interface Msg {
  id: string
  role: 'user' | 'brain'
  text: string
  photo?: string
  items?: ItemView[]
  chips?: { label: string; value: string }[]
  at: string
}

const router = useRouter()
const messages = ref<Msg[]>([])
const input = ref('')
const photo = ref('')
const busy = ref(false)
const textInput = ref<HTMLInputElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const scroller = ref<HTMLElement | null>(null)

const route = useRoute()
const uid = () => Math.random().toString(36).slice(2)

function push(msg: Omit<Msg, 'id' | 'at'>) {
  messages.value.push({ ...msg, id: uid(), at: new Date().toISOString() })
  nextTick(scrollDown)
}

function scrollDown() {
  nextTick(() => {
    scroller.value?.scrollTo({ top: scroller.value.scrollHeight, behavior: 'smooth' })
  })
}

// ── เริ่มต้น: ทักทาย + บอกสถานะคลัง ────────────────────────
// สร้างข้อความทักทายทันที (ไม่รอ onMounted) → SSR + client ตรงกัน
function greeting(): string {
  return items.value.length
    ? `สวัสดีครับอาจารย์ 🙏 คลังมี ${items.value.length} รายการแล้ว\nถ่ายรูปแล้วพูดว่าคืออะไร ผมจะเก็บให้ทันที — หรือถามอะไรก็ได้`
    : 'สวัสดีครับอาจารย์ 🙏 เริ่มจากถ่ายรูปของ แล้วพูดว่ามันคืออะไร ผมจะเก็บเข้าคลังให้เลย'
}

messages.value.push({
  role: 'brain',
  text: greeting(),
  id: 'greet',
  at: new Date().toISOString(),
  chips: [
    { label: '📦 มีกล่องอะไรบ้าง', value: 'มีกล่องอะไรบ้าง' },
    { label: '⏰ อะไรใกล้หมดอายุ', value: 'อะไรใกล้หมดอายุ' },
  ],
})

onMounted(async () => {
  if (!items.value.length) await refresh().catch(() => undefined)
  greetBacklog()

  // ถ้ามาจากปุ่มถ่ายรูปเดิม → เปิดกล้องให้เลย
  if (route.query.camera === '1') {
    router.replace({ path: '/', query: {} })
    openCamera()
  }

  // ถ้ามาจากการแตะกล่องในหน้า /boxes ให้ถามต่อทันที
  const ask = route.query.ask
  if (typeof ask === 'string' && ask.trim()) {
    router.replace({ path: '/', query: {} })
    send(ask)
  }
})

function greetBacklog() {
  // รายการที่บันทึกตอนออฟไลน์และยังไม่ได้ซิงก์
  if (pending.value.length) {
    push({
      role: 'brain',
      text: `มี ${pending.value.length} รายการที่บันทึกไว้ออฟไลน์ — จะซิงก์อัตโนมัติเมื่อมีเน็ตครับ`,
    })
  }
}

// ── ส่งข้อความ (พิมพ์ หรือ จากเสียง) ───────────────────────
async function send(text?: string) {
  const content = (text ?? input.value).trim()
  if (!content && !photo.value) return
  if (busy.value) return

  const photoToSend = photo.value
  photo.value = ''
  if (!text) input.value = ''

  push({ role: 'user', text: content || '📷 (รูปนี้คืออะไร?)', photo: photoToSend || undefined })
  busy.value = true

  try {
    const res = await $fetch<{
      intent: string
      message: string
      items?: ItemView[]
      created?: ItemView
      chips?: { label: string; value: string }[]
    }>('/api/brain/converse', {
      method: 'POST',
      body: { text: content, photo: photoToSend },
    })

    push({
      role: 'brain',
      text: res.message,
      items: res.items?.slice(0, 6),
      chips: res.chips,
    })

    // อัปเดตคลังให้ตรงทันที
    refresh().catch(() => undefined)
  } catch (e: any) {
    push({
      role: 'brain',
      text: 'ขอโทษครับ ตอนนี้ติดต่อสมองไม่ได้ — ' + (online.value ? 'ลองอีกครั้งนะครับ' : 'ออฟไลน์อยู่ จะบันทึกไว้ก่อน'),
    })
  } finally {
    busy.value = false
    await nextTick()
    textInput.value?.focus()
  }
}

// ── 🎤 พูด ─────────────────────────────────────────────────
function toggleMic() {
  if (listening.value) {
    stop()
    return
  }
  listen((text) => {
    if (text) send(text)
  })
}

// ── 📷 ถ่ายรูป ────────────────────────────────────────────
const cameraOn = ref(false)
const stream = ref<MediaStream | null>(null)
const videoEl = ref<HTMLVideoElement | null>(null)
const err = ref('')

async function openCamera() {
  err.value = ''
  if (!navigator.mediaDevices?.getUserMedia) {
    fileInput.value?.click()
    return
  }
  const attempts: MediaStreamConstraints[] = [
    { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false },
    { video: { facingMode: 'environment' }, audio: false },
    { video: true, audio: false },
  ]
  for (const c of attempts) {
    try {
      const s = await navigator.mediaDevices.getUserMedia(c)
      stream.value = s
      cameraOn.value = true
      await nextTick()
      if (videoEl.value) {
        videoEl.value.srcObject = s
        await videoEl.value.play()
      }
      return
    } catch {
      /* ลองอันถัดไป */
    }
  }
  err.value = 'เปิดกล้องไม่ได้ — ใช้อัปโหลดรูปแทนได้'
  fileInput.value?.click()
}

function closeCamera() {
  stream.value?.getTracks().forEach((t) => t.stop())
  stream.value = null
  cameraOn.value = false
}

function shrink(dataUrl: string, maxW = 760): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxW / img.width)
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      resolve(c.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

async function capture() {
  if (!videoEl.value) return
  const v = videoEl.value
  const c = document.createElement('canvas')
  c.width = v.videoWidth
  c.height = v.videoHeight
  c.getContext('2d')!.drawImage(v, 0, 0)
  photo.value = await shrink(c.toDataURL('image/jpeg', 0.85))
  closeCamera()
  await nextTick()
  textInput.value?.focus()
}

async function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  const reader = new FileReader()
  reader.onload = async () => {
    photo.value = await shrink(String(reader.result))
    ;(e.target as HTMLInputElement).value = ''
    await nextTick()
    textInput.value?.focus()
  }
  reader.readAsDataURL(f)
}

// ── ถามเร็ว ────────────────────────────────────────────────
const quick = [
  { icon: '📦', label: 'กล่อง', text: 'มีกล่องอะไรบ้าง' },
  { icon: '⏰', label: 'หมดอายุ', text: 'อะไรใกล้หมดอายุ' },
  { icon: '🔍', label: 'หาของ', text: '' },
]

const expiringCount = computed(
  () => items.value.filter((i) => i.status === 'expiring' || i.status === 'expired').length
)

onBeforeUnmount(closeCamera)
</script>

<template>
  <div class="chat">
    <!-- แถบบน -->
    <header class="chat-head">
      <div class="row" style="gap:10px">
        <div class="avatar">💎</div>
        <div>
          <div style="font-weight:800; font-size:15px">สมองเพชร</div>
          <div class="small" style="color:var(--emerald); display:flex; align-items:center; gap:5px">
            <span class="live-dot" :class="{ off: !connected }" />
            {{ online ? 'พร้อมรับคำสั่ง' : 'ออฟไลน์' }}
          </div>
        </div>
      </div>
      <div class="row" style="gap:6px">
        <span class="chip">{{ items.length }} รายการ</span>
        <span v-if="expiringCount" class="chip" style="color:var(--orange); border-color:#7c2d12">
          ⏰ {{ expiringCount }}
        </span>
      </div>
    </header>

    <!-- บทสนทนา -->
    <main ref="scroller" class="chat-body">
      <div v-for="m in messages" :key="m.id" class="bubble-row" :class="m.role">
        <div v-if="m.role === 'brain'" class="mini-avatar">💎</div>
        <div class="bubble" :class="m.role">
          <img v-if="m.photo" :src="m.photo" class="bubble-photo" alt="รูปของ" />
          <div style="white-space:pre-wrap">{{ m.text }}</div>

          <div v-if="m.items?.length" class="bubble-items">
            <NuxtLink
              v-for="it in m.items"
              :key="it.id"
              :to="`/item/${it.id}`"
              class="bi"
            >
              <img v-if="it.photo" :src="it.photo" class="bi-photo" alt="" />
              <span v-else class="bi-photo bi-empty">📦</span>
              <span class="bi-text">
                <b>{{ it.name }}</b>
                <small>{{ it.location.box }} · {{ it.freshness }}%</small>
              </span>
            </NuxtLink>
          </div>

          <div v-if="m.chips?.length" class="chips">
            <button v-for="c in m.chips" :key="c.value" class="chip-btn" @click="send(c.value)">
              {{ c.label }}
            </button>
          </div>
        </div>
      </div>

      <!-- กำลังฟัง -->
      <div v-if="listening" class="bubble-row brain">
        <div class="mini-avatar">💎</div>
        <div class="bubble brain listening">
          <span class="wave"><i /><i /><i /><i /></span>
          <span>{{ interim || 'กำลังฟัง… พูดได้เลยครับ' }}</span>
        </div>
      </div>

      <div v-if="busy" class="bubble-row brain">
        <div class="mini-avatar">💎</div>
        <div class="bubble brain"><span class="typing"><i /><i /><i /></span></div>
      </div>
    </main>

    <!-- กล้อง (overlay) -->
    <div v-if="cameraOn" class="camera-overlay">
      <video ref="videoEl" class="camera-video" playsinline autoplay muted />
      <div class="camera-ui">
        <button class="cam-close" @click="closeCamera">✕</button>
        <button class="shutter" aria-label="ถ่ายรูป" @click="capture"><span /></button>
        <div class="cam-hint">ถ่ายรูปของ แล้วพูดว่าคืออะไร</div>
      </div>
    </div>

    <!-- รูปที่รอส่ง -->
    <div v-if="photo" class="photo-preview">
      <img :src="photo" alt="รูปที่ถ่าย" />
      <div class="pp-info">
        <div style="font-weight:700; font-size:13px">📷 ถ่ายแล้ว</div>
        <div class="small muted">พูดหรือพิมพ์ว่าคืออะไร</div>
      </div>
      <button class="btn small" @click="photo = ''">✕</button>
    </div>

    <p v-if="voiceError" class="small" style="color:var(--orange); padding:0 16px 6px; margin:0">{{ voiceError }}</p>
    <p v-if="err" class="small" style="color:var(--red); padding:0 16px 6px; margin:0">{{ err }}</p>

    <!-- แถบพิมพ์ -->
    <footer class="composer">
      <button class="round-btn" title="ถ่ายรูป" @click="openCamera">📷</button>
      <input
        ref="fileInput"
        type="file"
        accept="image/*"
        capture="environment"
        style="display:none"
        @change="onFile"
      />
      <input
        ref="textInput"
        v-model="input"
        class="chat-input"
        :placeholder="photo ? 'พูดว่าคืออะไร…' : 'พูดหรือพิมพ์… เช่น เสื้อแดงอยู่ในกล่อง 3'"
        @keyup.enter="send()"
      />
      <button
        class="round-btn mic"
        :class="{ active: listening }"
        :title="voiceSupported ? 'พูด' : 'เบราว์เซอร์ไม่รองรับเสียง'"
        :disabled="!voiceSupported"
        @click="toggleMic"
      >
        🎤
      </button>
      <button
        class="round-btn send"
        :disabled="busy || (!input.trim() && !photo)"
        title="ส่ง"
        @click="send()"
      >
        ➤
      </button>
    </footer>

    <!-- ทางลัด -->
    <div class="quick-row">
      <button v-for="q in quick" :key="q.label" class="quick" @click="q.text ? send(q.text) : textInput?.focus()">
        {{ q.icon }} {{ q.label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.chat {
  display: flex; flex-direction: column;
  height: calc(100dvh - 140px);
  max-width: 760px; margin: 0 auto;
  background: var(--bg);
}
.chat-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 10px 4px 12px; border-bottom: 1px solid var(--border);
}
.avatar {
  width: 38px; height: 38px; border-radius: 11px; flex-shrink: 0;
  background: var(--panel-2); border: 1px solid var(--border-2);
  display: grid; place-items: center; font-size: 20px;
}
.chat-body {
  flex: 1; overflow-y: auto; padding: 16px 4px 8px;
  display: flex; flex-direction: column; gap: 14px;
  overscroll-behavior: contain;
}
.bubble-row { display: flex; gap: 8px; align-items: flex-end; }
.bubble-row.user { justify-content: flex-end; }
.mini-avatar {
  width: 26px; height: 26px; border-radius: 8px; flex-shrink: 0;
  background: var(--panel-2); border: 1px solid var(--border);
  display: grid; place-items: center; font-size: 13px;
}
.bubble {
  max-width: 82%; padding: 11px 14px; border-radius: 16px;
  font-size: 14.5px; line-height: 1.55;
  border: 1px solid var(--border);
}
.bubble.brain {
  background: var(--panel); border-bottom-left-radius: 5px;
}
.bubble.user {
  background: #0c2a33; border-color: #155e75; border-bottom-right-radius: 5px;
}
.bubble.listening { display: flex; align-items: center; gap: 10px; }
.bubble-photo {
  display: block; width: 100%; max-width: 240px; border-radius: 10px;
  margin-bottom: 8px; border: 1px solid var(--border-2);
}
.bubble-items { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
.bi {
  display: flex; gap: 9px; align-items: center;
  background: var(--bg-2); border: 1px solid var(--border);
  border-radius: 10px; padding: 7px 9px; color: inherit;
}
.bi:hover { border-color: var(--border-2); text-decoration: none; }
.bi-photo { width: 34px; height: 34px; border-radius: 7px; object-fit: cover; flex-shrink: 0; }
.bi-empty { display: grid; place-items: center; background: var(--panel-2); font-size: 15px; }
.bi-text { display: flex; flex-direction: column; line-height: 1.3; min-width: 0; }
.bi-text small { color: var(--text-dim); font-size: 11.5px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.chip-btn {
  background: var(--bg-2); border: 1px solid var(--border-2); color: var(--text);
  border-radius: 999px; padding: 6px 12px; font-size: 12.5px; font-weight: 600; cursor: pointer;
}
.chip-btn:hover { border-color: var(--cyan); color: var(--cyan); }

/* typing / wave */
.typing { display: inline-flex; gap: 4px; }
.typing i {
  width: 6px; height: 6px; border-radius: 50%; background: var(--text-faint);
  animation: bounce 1.2s infinite;
}
.typing i:nth-child(2) { animation-delay: .15s; }
.typing i:nth-child(3) { animation-delay: .3s; }
@keyframes bounce { 0%,60%,100% { transform: translateY(0); opacity: .5; } 30% { transform: translateY(-4px); opacity: 1; } }
.wave { display: inline-flex; align-items: center; gap: 3px; height: 18px; }
.wave i {
  width: 3px; border-radius: 2px; background: var(--cyan);
  animation: wave 1s infinite ease-in-out;
}
.wave i:nth-child(1) { height: 7px; }
.wave i:nth-child(2) { height: 14px; animation-delay: .1s; }
.wave i:nth-child(3) { height: 18px; animation-delay: .2s; }
.wave i:nth-child(4) { height: 10px; animation-delay: .3s; }
@keyframes wave { 0%,100% { transform: scaleY(.5); } 50% { transform: scaleY(1); } }

/* composer */
.composer {
  display: flex; align-items: center; gap: 7px;
  padding: 10px 0 calc(10px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--border);
}
.round-btn {
  width: 42px; height: 42px; border-radius: 50%; flex-shrink: 0;
  background: var(--panel-2); border: 1px solid var(--border-2);
  display: grid; place-items: center; font-size: 17px; cursor: pointer; color: var(--text);
}
.round-btn:hover { border-color: var(--cyan); }
.round-btn.mic.active {
  background: #7f1d1d; border-color: var(--red); color: #fff;
  animation: micpulse 1.2s infinite;
}
@keyframes micpulse { 0%,100% { box-shadow: 0 0 0 0 rgba(239,68,68,.5); } 50% { box-shadow: 0 0 0 10px rgba(239,68,68,0); } }
.round-btn.mic:disabled { opacity: .4; }
.round-btn.send { background: var(--cyan); border-color: var(--cyan); color: #06202a; font-weight: 800; }
.round-btn.send:disabled { opacity: .35; }
.chat-input {
  flex: 1; min-width: 0; height: 42px; border-radius: 21px;
  border: 1px solid var(--border-2); background: var(--bg-2);
  color: var(--text); padding: 0 16px; font-size: 16px; outline: none;
}
.chat-input:focus { border-color: var(--cyan); }

.quick-row {
  display: flex; gap: 7px; padding: 0 0 calc(8px + env(safe-area-inset-bottom));
  overflow-x: auto;
}
.quick {
  background: var(--panel); border: 1px solid var(--border); color: var(--text-dim);
  border-radius: 999px; padding: 6px 13px; font-size: 12.5px; font-weight: 600;
  white-space: nowrap; cursor: pointer;
}
.quick:hover { color: var(--text); border-color: var(--border-2); }

/* photo preview */
.photo-preview {
  display: flex; align-items: center; gap: 10px;
  padding: 8px; margin-bottom: 8px;
  background: var(--panel); border: 1px solid var(--border-2); border-radius: 12px;
}
.photo-preview img { width: 52px; height: 52px; object-fit: cover; border-radius: 9px; }
.pp-info { flex: 1; }

/* camera overlay */
.camera-overlay {
  position: fixed; inset: 0; z-index: 100; background: #000;
  display: flex; flex-direction: column;
}
.camera-video { flex: 1; width: 100%; object-fit: cover; }
.camera-ui {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: flex-end; padding: 24px 20px calc(30px + env(safe-area-inset-bottom));
  gap: 14px;
}
.cam-close {
  position: absolute; top: calc(14px + env(safe-area-inset-top)); left: 14px;
  width: 40px; height: 40px; border-radius: 50%;
  background: rgba(0,0,0,.55); border: 1px solid rgba(255,255,255,.25);
  color: #fff; font-size: 17px; cursor: pointer;
}
.shutter {
  width: 72px; height: 72px; border-radius: 50%;
  background: rgba(255,255,255,.18); border: 3px solid #fff;
  display: grid; place-items: center; cursor: pointer;
}
.shutter span { width: 56px; height: 56px; border-radius: 50%; background: #fff; display: block; }
.shutter:active span { transform: scale(.92); }
.cam-hint {
  color: #fff; font-size: 13px; font-weight: 600;
  background: rgba(0,0,0,.5); padding: 6px 14px; border-radius: 999px;
}

/* มือถือ: เต็มจอ ไม่มี padding ของ layout */
@media (max-width: 820px) {
  .chat { height: calc(100dvh - 160px - env(safe-area-inset-bottom)); }
}
</style>
