<script setup lang="ts">
useHead({ title: 'ตั้งค่า — StockWay' })

const { installed, installPrompt, online, install } = usePwa()
const { data: serverInfo } = await useAsyncData('app-info', () =>
  $fetch<{ version: string; brain: string; pwa: { offlineQueue: boolean } }>('/api/app/info').catch(() => null)
)
const appInfo = computed(() => ({
  version: serverInfo.value?.version ?? '1.1.0',
  brainVersion: serverInfo.value?.brain ?? 'Diamond Multi-Brain L0–L5',
  build: 'PWA / Android',
}))
const { items, pending, syncQueue, refresh, loaded } = useInventory()
const { connected } = useRealtime()
const { permission, supported, request, checkExpiring } = useNotify()

onMounted(async () => {
  if (!loaded.value) await refresh().catch(() => undefined)
})

async function enableNotifications() {
  const p = await request()
  if (p === 'granted') {
    const r = await checkExpiring(items.value, { force: true })
    message.value = r.shown ? `ส่งแจ้งเตือน ${r.shown} รายการแล้ว` : 'ยังไม่มีของใกล้หมดอายุ'
  } else {
    message.value = 'ยังไม่ได้รับอนุญาตการแจ้งเตือน'
  }
}

async function testNotification() {
  const ok = await show('💎 StockWay ทดสอบ', 'การแจ้งเตือนทำงานแล้ว — จะเตือนเมื่อของใกล้หมดอายุ')
  message.value = ok ? 'ส่งทดสอบแล้ว ✓' : 'ส่งไม่ได้ — ต้องอนุญาตการแจ้งเตือนก่อน'
}

const expiringCount = computed(
  () => items.value.filter((i) => i.status === 'expiring' || i.status === 'expired').length
)

const syncing = ref(false)
const message = ref('')
const { show } = useNotify()

async function doSync() {
  syncing.value = true
  message.value = ''
  try {
    await syncQueue()
    await refresh()
    message.value = pending.value.length ? `ยังเหลือ ${pending.value.length} รายการ` : 'ซิงก์ครบแล้ว ✓'
  } catch {
    message.value = 'ซิงก์ไม่สำเร็จ — ตรวจสอบการเชื่อมต่อ'
  } finally {
    syncing.value = false
  }
}

function clearCache() {
  try {
    localStorage.removeItem('sw-items-cache')
    message.value = 'ล้างแคชในเครื่องแล้ว'
  } catch {
    /* ignore */
  }
}

const cacheCount = computed(() => {
  if (!import.meta.client) return 0
  try {
    return JSON.parse(localStorage.getItem('sw-items-cache') || '[]').length
  } catch {
    return 0
  }
})
</script>

<template>
  <div class="wrap">
    <header style="margin-bottom:18px">
      <h1 class="page-title">⚙️ ตั้งค่า</h1>
      <p class="muted" style="margin:4px 0 0">ข้อมูลแอป · การซิงก์ · ที่เก็บในเครื่อง</p>
    </header>

    <div class="grid grid-2">
      <section class="card">
        <h2 class="sec">📱 แอป</h2>
        <div class="kv"><span class="muted">เวอร์ชัน</span><b>{{ appInfo.version }}</b></div>
        <div class="kv"><span class="muted">สมอง</span><b>{{ appInfo.brainVersion }}</b></div>
        <div class="kv"><span class="muted">แพลตฟอร์ม</span><b>{{ appInfo.build }}</b></div>
        <div class="kv">
          <span class="muted">สถานะติดตั้ง</span>
          <b :style="{ color: installed ? 'var(--emerald)' : 'var(--amber)' }">
            {{ installed ? 'ติดตั้งเป็นแอปแล้ว' : 'เปิดในเบราว์เซอร์' }}
          </b>
        </div>
        <div class="kv">
          <span class="muted">เชื่อมต่อเซิร์ฟเวอร์</span>
          <b :style="{ color: online && connected ? 'var(--emerald)' : 'var(--orange)' }">
            {{ !online ? 'ออฟไลน์' : connected ? 'ออนไลน์ + real-time' : 'ออนไลน์' }}
          </b>
        </div>
        <button v-if="installPrompt?.canInstall" class="btn btn-primary wide" @click="install">
          ⬇ ติดตั้ง StockWay
        </button>
        <NuxtLink v-else to="/install" class="btn wide">📲 วิธีติดตั้งบนมือถือ</NuxtLink>
      </section>

      <section class="card">
        <h2 class="sec">🔄 การซิงก์</h2>
        <div class="kv"><span class="muted">รายการในคลัง</span><b>{{ items.length }}</b></div>
        <div class="kv">
          <span class="muted">รอซิงก์</span>
          <b :style="{ color: pending.length ? 'var(--cyan)' : 'var(--emerald)' }">{{ pending.length }}</b>
        </div>
        <div class="kv"><span class="muted">แคชในเครื่อง</span><b>{{ cacheCount }} รายการ</b></div>

        <button class="btn btn-primary wide" :disabled="syncing || !online" @click="doSync">
          {{ syncing ? '⏳ กำลังซิงก์…' : '🔄 ซิงก์ตอนนี้' }}
        </button>
        <button class="btn wide" style="margin-top:8px" @click="clearCache">🧹 ล้างแคชในเครื่อง</button>

        <p v-if="message" class="small" style="margin:10px 0 0; color:var(--cyan)">{{ message }}</p>
        <p class="small faint" style="margin:10px 0 0">
          รายการที่บันทึกตอนออฟไลน์จะถูกเก็บในเครื่องและซิงก์อัตโนมัติเมื่อกลับมาออนไลน์
        </p>
      </section>
    </div>

    <section class="card" style="margin-top:14px">
      <h2 class="sec">🔔 การแจ้งเตือน</h2>
      <div class="kv">
        <span class="muted">สถานะสิทธิ์</span>
        <b :style="{ color: permission === 'granted' ? 'var(--emerald)' : permission === 'denied' ? 'var(--red)' : 'var(--amber)' }">
          {{ permission === 'granted' ? 'อนุญาตแล้ว' : permission === 'denied' ? 'ถูกปิดกั้น' : permission === 'unsupported' ? 'ไม่รองรับ' : 'ยังไม่อนุญาต' }}
        </b>
      </div>
      <div class="kv"><span class="muted">ของต้องจัดการ</span><b>{{ expiringCount }} รายการ</b></div>
      <div class="row" style="gap:8px; margin-top:10px">
        <button v-if="permission !== 'granted'" class="btn btn-primary" style="flex:1" :disabled="!supported" @click="enableNotifications">
          🔔 เปิดการแจ้งเตือน
        </button>
        <button v-else class="btn" style="flex:1" @click="testNotification">🔔 ทดสอบแจ้งเตือน</button>
        <button v-if="permission === 'granted'" class="btn" :disabled="!expiringCount" @click="checkExpiring(items, { force: true })">
          ⏰ เช็กวันหมดอายุ
        </button>
      </div>
      <p class="small faint" style="margin:10px 0 0">
        จะเตือนวันละครั้งเมื่อมีของใกล้หมดอายุ (≤7 วัน) หรือหมดอายุแล้ว
        และแสดงตัวเลขบนไอคอนแอป (Android)
      </p>
    </section>

    <section class="card" style="margin-top:14px">
      <h2 class="sec">💡 วิธีใช้บนมือถือ</h2>
      <ul class="tips">
        <li><b>ถ่ายของเข้าคลัง:</b> แตะปุ่ม 📸 กลางแถบล่าง → ถ่ายรูป → ตรวจผลจากสมองตา → ใส่ตำแหน่ง → เก็บ</li>
        <li><b>ย้ายของ:</b> เปิดรายการในคลัง → กด “📍 ย้ายตำแหน่ง” → ระบุกล่องใหม่</li>
        <li><b>ถามสมอง:</b> หน้า 💎 สมองเพชร พิมพ์คำถาม เช่น “อะไรใกล้วันหมดอายุ”</li>
        <li><b>ออฟไลน์:</b> ใช้ในคลังที่ไม่มีสัญญาณได้ ของจะซิงก์เมื่อมีเน็ต</li>
        <li><b>ประหยัดแบต:</b> ปิดหน้ากล้องเมื่อไม่ใช้ (ระบบหยุดกล้องให้เมื่อสลับแอป)</li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.wrap { max-width: 900px; margin: 0 auto; }
.sec { font-size: 16px; font-weight: 700; margin: 0 0 12px; }
.kv {
  display: flex; justify-content: space-between; gap: 10px;
  padding: 9px 0; border-bottom: 1px solid var(--border); font-size: 14px;
}
.kv:last-of-type { border-bottom: none; margin-bottom: 8px; }
.wide { width: 100%; justify-content: center; margin-top: 10px; }
.tips { margin: 0; padding-left: 18px; font-size: 13.5px; color: var(--text-dim); }
.tips li { margin-bottom: 8px; }
</style>
