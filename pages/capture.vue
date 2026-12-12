<script setup lang="ts">
import type { RecognizeDraft, ItemLocation } from '#shared/types'

useHead({ title: 'ถ่ายรูปเข้าคลัง — StockWay' })

const { create, online, pending } = useInventory()

const videoEl = ref<HTMLVideoElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const photo = ref('')
const cameraError = ref('')
const cameraOn = ref(false)
const busy = ref(false)
const savedItem = ref<{ id: string; name: string; offline?: boolean } | null>(null)

const draft = ref<RecognizeDraft | null>(null)
const hint = ref('')
const location = reactive<ItemLocation>({ warehouse: 'บ้าน', zone: 'ครัว', shelf: 'ชั้น 1', box: 'กล่องทั่วไป' })
const extra = reactive({ quantity: 1, notes: '' })

const { items } = useInventory()
const warehouses = computed(() => [...new Set(items.value.map((i) => i.location.warehouse))])

const isSecureContextOk = computed(
  () =>
    import.meta.client &&
    (window.isSecureContext || ['localhost', '127.0.0.1'].includes(window.location.hostname))
)

// กล้องหน้า/หลัง (vivo Y20 มีทั้งคู่) — จำค่าไว้ใน localStorage
const facing = ref<'environment' | 'user'>('environment')
onMounted(() => {
  try {
    const saved = localStorage.getItem('sw-camera-facing')
    if (saved === 'user' || saved === 'environment') facing.value = saved
  } catch {
    /* ignore */
  }
})

async function startCamera() {
  cameraError.value = ''
  if (!navigator.mediaDevices?.getUserMedia) {
    cameraError.value =
      'เบราว์เซอร์นี้ไม่รองรับกล้องในเว็บ — ใช้ปุ่ม “อัปโหลด / ถ่ายจากแอปกล้อง” แทนได้เลย'
    return
  }
  if (!isSecureContextOk.value) {
    cameraError.value = 'กล้องใช้ได้เฉพาะ https หรือ localhost — ตอนนี้ใช้ปุ่มอัปโหลดรูปแทนได้'
    return
  }

  // ลองไล่จากต้องการมาก → น้อย (vivo Y20 / Android บางรุ่นเข้มงวดเรื่อง constraint)
  const attempts: MediaStreamConstraints[] = [
    {
      video: {
        facingMode: { ideal: facing.value },
        width: { ideal: 1280 },
        height: { ideal: 960 },
      },
      audio: false,
    },
    { video: { facingMode: facing.value }, audio: false },
    { video: true, audio: false },
  ]

  let lastErr: any = null
  for (const constraints of attempts) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      if (videoEl.value) {
        videoEl.value.srcObject = stream
        videoEl.value.setAttribute('playsinline', 'true')
        videoEl.value.setAttribute('autoplay', 'true')
        await videoEl.value.play()
        cameraOn.value = true
        cameraError.value = ''
        return
      }
    } catch (e) {
      lastErr = e
    }
  }

  const name = lastErr?.name ?? ''
  cameraError.value =
    name === 'NotAllowedError'
      ? 'ยังไม่ได้อนุญาตกล้อง — แตะไอคอน 🔒 ข้างแถบที่อยู่ Chrome แล้วเปิดสิทธิ์ “กล้อง”'
      : name === 'NotFoundError'
        ? 'ไม่พบกล้องบนเครื่องนี้ — ใช้ปุ่มอัปโหลดรูปแทนได้'
        : 'เปิดกล้องไม่ได้: ' + (lastErr?.message ?? lastErr) + ' — ใช้ปุ่มอัปโหลดรูปแทนได้'
}

function stopCamera() {
  const stream = videoEl.value?.srcObject as MediaStream | null
  stream?.getTracks().forEach((t) => t.stop())
  if (videoEl.value) videoEl.value.srcObject = null
  cameraOn.value = false
}

/** สลับกล้องหน้า/หลัง แล้วเปิดใหม่ */
async function switchCamera() {
  facing.value = facing.value === 'environment' ? 'user' : 'environment'
  try {
    localStorage.setItem('sw-camera-facing', facing.value)
  } catch {
    /* ignore */
  }
  if (cameraOn.value) {
    stopCamera()
    await nextTick()
    await startCamera()
  }
}

const facingLabel = computed(() => (facing.value === 'environment' ? 'หลัง' : 'หน้า'))

/** จับสีเด่นจากภาพ (คืนชื่อสีพื้นฐาน) */
function dominantColorName(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = 32; c.height = 32
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0, 32, 32)
      const d = ctx.getImageData(0, 0, 32, 32).data
      let r = 0, g = 0, b = 0, n = 0
      for (let i = 0; i < d.length; i += 4) { r += d[i]!; g += d[i + 1]!; b += d[i + 2]!; n++ }
      r /= n; g /= n; b /= n
      const max = Math.max(r, g, b), min = Math.min(r, g, b)
      if (max - min < 30) return resolve(max > 200 ? 'white' : max < 60 ? 'black' : 'gray')
      if (r > g && r > b) return resolve(b > 120 ? 'pink' : g > 120 ? 'orange' : 'red')
      if (g > r && g > b) return resolve(b > 120 ? 'cyan' : 'green')
      return resolve(g > 150 ? 'cyan' : 'blue')
    }
    img.onerror = () => resolve('')
    img.src = dataUrl
  })
}

/** ย่อรูปก่อนส่ง (ประหยัด bandwidth) */
function shrink(dataUrl: string, maxW = 800): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxW / img.width)
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      resolve(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

async function snap() {
  if (!videoEl.value || !canvasEl.value) return
  const v = videoEl.value
  const c = canvasEl.value
  c.width = v.videoWidth
  c.height = v.videoHeight
  c.getContext('2d')!.drawImage(v, 0, 0)
  const raw = c.toDataURL('image/jpeg', 0.9)
  await processPhoto(raw)
}

async function onFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = async () => processPhoto(String(reader.result))
  reader.readAsDataURL(file)
}

async function processPhoto(raw: string) {
  savedItem.value = null
  photo.value = await shrink(raw)
  busy.value = true
  try {
    const color = await dominantColorName(photo.value)
    draft.value = await $fetch<RecognizeDraft>('/api/brain/recognize', {
      method: 'POST',
      body: { photo: photo.value, dominantColor: color, hint: hint.value || undefined },
    })
    extra.quantity = draft.value.quantity
  } finally {
    busy.value = false
  }
}

async function analyzeAgain() {
  if (!photo.value) return
  busy.value = true
  try {
    const color = await dominantColorName(photo.value)
    draft.value = await $fetch<RecognizeDraft>('/api/brain/recognize', {
      method: 'POST',
      body: { photo: photo.value, dominantColor: color, hint: hint.value || undefined },
    })
  } finally {
    busy.value = false
  }
}

async function save() {
  if (!draft.value) return
  busy.value = true
  try {
    const item = await create({
      ...draft.value,
      photo: photo.value,
      quantity: extra.quantity,
      notes: extra.notes,
      location: { ...location },
    })
    savedItem.value = {
      id: item.id,
      name: item.name,
      offline: item.id.startsWith('local_'),
    }
    draft.value = null
    photo.value = ''
  } finally {
    busy.value = false
  }
}

function reset() {
  savedItem.value = null
  draft.value = null
  photo.value = ''
  hint.value = ''
  extra.notes = ''
}

onMounted(() => {
  // Android: หยุดกล้องเมื่อสลับแอป แล้วกลับมาเปิดเองไม่ได้ (ต้องให้ผู้ใช้กด)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && cameraOn.value) stopCamera()
  })
})

onBeforeUnmount(stopCamera)
</script>

<template>
  <div>
    <header style="margin-bottom:20px">
      <h1 class="page-title">📸 ถ่ายรูปเข้าคลัง</h1>
      <p class="muted" style="margin:4px 0 0">
        ใช้กล้องจาก Chrome / เบราว์เซอร์ หรืออัปโหลดรูป → สมองตาระบุของ → จำตำแหน่งเข้าคลัง
      </p>
      <div v-if="!online || pending.length" class="row small" style="margin-top:8px; flex-wrap:wrap">
        <span v-if="!online" class="chip" style="color:var(--orange); border-color:#7c2d12">📡 ออฟไลน์ — บันทึกในเครื่องก่อน</span>
        <span v-if="pending.length" class="chip" style="color:var(--cyan); border-color:#155e75">
          ⏳ รอซิงก์ {{ pending.length }} รายการ
        </span>
      </div>
    </header>

    <div v-if="savedItem" class="card saved-card">
      <div style="font-size:40px">{{ savedItem.offline ? '📥' : '✅' }}</div>
      <h2 style="margin:6px 0">{{ savedItem.offline ? 'บันทึกไว้ในเครื่องแล้ว' : 'บันทึกเข้าคลังแล้ว!' }}</h2>
      <p class="muted" style="margin-top:0">
        "{{ savedItem.name }}" ถูกเก็บพร้อมตำแหน่งและประวัติแล้ว
        <template v-if="savedItem.offline">
          <br />ตอนนี้ออฟไลน์ — ระบบจะซิงก์เข้าคลังให้อัตโนมัติเมื่อกลับมาออนไลน์
        </template>
      </p>
      <div class="row" style="justify-content:center">
        <NuxtLink :to="`/item/${savedItem.id}`" class="btn">ดูรายละเอียด</NuxtLink>
        <button class="btn btn-primary" @click="reset">ถ่ายรายการต่อไป</button>
      </div>
    </div>

    <div v-else class="layout">
      <!-- Camera / photo -->
      <section class="card">
        <div class="row-between" style="margin-bottom:12px">
          <h2 class="section-title">1. ถ่ายรูป</h2>
          <span v-if="cameraOn" class="chip" style="color:var(--emerald)">● กล้องทำงาน</span>
        </div>

        <div v-if="!photo" class="cam-box">
          <video ref="videoEl" class="video" :class="{ show: cameraOn }" playsinline muted />
          <div v-if="!cameraOn" class="cam-placeholder">
            <div style="font-size:44px">📷</div>
            <p class="muted small">เปิดกล้องเพื่อถ่ายของเข้าคลัง</p>
            <button class="btn btn-primary" @click="startCamera">เปิดกล้อง</button>
          </div>
        </div>
        <div v-else class="cam-box">
          <img :src="photo" class="video show" alt="รูปของ" />
        </div>

        <canvas ref="canvasEl" style="display:none" />

        <p v-if="cameraError" class="small" style="color:var(--red)">{{ cameraError }}</p>

        <div class="cam-actions">
          <template v-if="!photo">
            <button v-if="cameraOn" class="btn btn-primary grow" :disabled="busy" @click="snap">
              {{ busy ? '⏳ กำลังวิเคราะห์…' : '📸 ถ่าย + ให้สมองดู' }}
            </button>
            <button v-if="cameraOn" class="btn" @click="switchCamera">🔄 กล้อง{{ facingLabel }}</button>
            <button v-if="cameraOn" class="btn" @click="stopCamera">ปิดกล้อง</button>
            <label class="btn grow">
              🖼 อัปโหลด / ถ่ายจากแอปกล้อง
              <input type="file" accept="image/*" capture="environment" style="display:none" @change="onFile" />
            </label>
          </template>
          <template v-else>
            <button class="btn grow" :disabled="busy" @click="reset">↩ ถ่ายใหม่</button>
            <button class="btn grow" :disabled="busy" @click="analyzeAgain">🔄 ให้สมองดูอีกครั้ง</button>
          </template>
        </div>
      </section>

      <!-- Brain result + location -->
      <section class="card">
        <h2 class="section-title" style="margin-bottom:12px">2. สมองตาระบุ + จำตำแหน่ง</h2>

        <div v-if="busy" class="muted small">👁️ Vision Brain กำลังดูรูป…</div>

        <template v-else-if="draft">
          <div class="draft-box">
            <div class="row-between">
              <div>
                <div style="font-size:19px; font-weight:800">{{ draft.name }}</div>
                <div class="small muted">{{ draft.category }} · {{ draft.unit }}</div>
              </div>
              <span class="chip" :style="{ color: draft.confidence >= 0.8 ? 'var(--emerald)' : 'var(--amber)' }">
                มั่นใจ {{ Math.round(draft.confidence * 100) }}%
              </span>
            </div>
            <p class="small faint" style="margin:8px 0 0">💡 {{ draft.reason }}</p>
            <div class="row small" style="margin-top:8px; flex-wrap:wrap">
              <span v-for="t in draft.tags" :key="t" class="chip">#{{ t }}</span>
            </div>
          </div>

          <div class="grid grid-2" style="margin-top:14px">
            <div>
              <label class="small muted">จำนวน</label>
              <input v-model.number="extra.quantity" type="number" min="1" class="input" />
            </div>
            <div>
              <label class="small muted">วันหมดอายุ</label>
              <input v-model="draft.expiryDate" type="date" class="input" />
            </div>
          </div>

          <div style="margin-top:14px">
            <div class="small muted" style="margin-bottom:6px">📍 ตำแหน่งจัดเก็บ (Location Brain)</div>
            <div class="grid grid-2">
              <div>
                <label class="small faint">คลัง / สถานที่</label>
                <input v-model="location.warehouse" class="input" list="wh-capture" />
                <datalist id="wh-capture">
                  <option v-for="w in warehouses" :key="w" :value="w" />
                </datalist>
              </div>
              <div>
                <label class="small faint">โซน</label>
                <input v-model="location.zone" class="input" placeholder="ครัว / โซน A" />
              </div>
              <div>
                <label class="small faint">ชั้น / แถว</label>
                <input v-model="location.shelf" class="input" placeholder="ชั้น 1 / แถว 3" />
              </div>
              <div>
                <label class="small faint">กล่อง / หีบห่อ</label>
                <input v-model="location.box" class="input" placeholder="กล่องอาหาร" />
              </div>
            </div>
          </div>

          <div style="margin-top:12px">
            <label class="small muted">บันทึกเพิ่มเติม</label>
            <input v-model="extra.notes" class="input" placeholder="เช่น ของใช้ประจำบ้าน" />
          </div>

          <div class="row" style="margin-top:16px; justify-content:flex-end">
            <button class="btn btn-primary" :disabled="busy" @click="save">💾 เก็บเข้าคลัง</button>
          </div>
        </template>

        <div v-else-if="!busy" class="fake-drop">
          <div style="font-size:34px">👁️</div>
          <p class="muted small" style="margin:6px 0 14px">
            สมองตาจะระบุชื่อของ หมวดหมู่ และวันหมดอายุให้อัตโนมัติ<br />
            หรือถ้าอยากบอกสมองล่วงหน้า พิมพ์คำใบ้แล้วถ่าย
          </p>
          <input v-model="hint" class="input" placeholder="คำใบ้ เช่น ข้าวสาร / นม / สายชาร์จ (ไม่บังคับ)" />
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.page-title { font-size: 27px; font-weight: 800; margin: 0; }
.section-title { font-size: 16px; font-weight: 700; margin: 0; }
.layout { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: start; }
@media (max-width: 1000px) { .layout { grid-template-columns: 1fr; } }
.cam-box {
  position: relative; width: 100%; aspect-ratio: 4 / 3;
  background: var(--bg-2); border: 1px dashed var(--border-2); border-radius: 12px;
  overflow: hidden; display: grid; place-items: center;
}
.video { width: 100%; height: 100%; object-fit: cover; display: none; }
.video.show { display: block; }
.cam-placeholder { position: absolute; inset: 0; display: grid; place-items: center; align-content: center; gap: 6px; text-align: center; padding: 12px; }
.grow { flex: 1; }
.cam-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
@media (max-width: 820px) {
  .cam-box { aspect-ratio: 3 / 4; }
  .cam-actions { flex-direction: column; gap: 10px; }
  .cam-actions .btn { width: 100%; }
  .layout { gap: 12px; }
}
.saved-card { text-align: center; padding: 44px 20px; max-width: 620px; margin: 40px auto; }
.draft-box { background: var(--bg-2); border: 1px solid var(--border-2); border-radius: 12px; padding: 14px; }
.fake-drop { text-align: center; padding: 30px 10px; }
</style>
