<script setup lang="ts">
import type { BrainLobe, ActivityEntry } from '#shared/types'

useHead({ title: 'StockWay — แดชบอร์ดคลังของอัจฉริยะ' })

const { items, loaded, refresh } = useInventory()
const { connected } = useRealtime()

const query = ref('')

// ใช้ useAsyncData โดยตรง → ค่าถูก serialize/hydrate ให้อัตโนมัติ ไม่เกิด hydration mismatch
const { data: brainStatus, refresh: refreshBrains } = await useAsyncData('brain-status', () =>
  $fetch<{ brains: BrainLobe[]; activity: ActivityEntry[] }>('/api/brain/status')
)
const brains = computed(() => brainStatus.value?.brains ?? [])

// activity เป็น ref ธรรมดาเริ่มจาก payload ของ SSR แล้วอัปเดตสดผ่าน SSE
const activity = ref<ActivityEntry[]>(brainStatus.value?.activity ?? [])
watch(brainStatus, (v) => {
  if (v?.activity?.length) activity.value = v.activity
})

await refresh()

const { on } = useRealtime()
on('activity', ({ data }) => {
  activity.value = [data.entry, ...activity.value].slice(0, 30)
})
on('item:created', (msg) => {
  // แทรกรายการใหม่จาก payload ของ SSE ทันที + รีเฟรชสถานะสมอง
  const view = msg.data?.item
  if (view && !items.value.some((i) => i.id === view.id)) items.value.unshift(view)
  refreshBrains()
})
on('item:updated', (msg) => {
  const view = msg.data?.item
  const idx = items.value.findIndex((i) => i.id === view?.id)
  if (idx >= 0) items.value[idx] = view
  refreshBrains()
})
on('item:deleted', ({ data }) => {
  items.value = items.value.filter((i) => i.id !== data.id)
  refreshBrains()
})

// ── สถิติรวม ─────────────────────────────────────────────
const totalItems = computed(() => items.value.length)
const totalUnits = computed(() => items.value.reduce((s, i) => s + i.quantity, 0))
const avgFreshness = computed(() =>
  items.value.length ? Math.round(items.value.reduce((s, i) => s + i.freshness, 0) / items.value.length) : 0
)
const expiringSoon = computed(() =>
  items.value.filter((i) => i.status === 'expiring' || i.status === 'expired')
)
const warehouses = computed(() => [...new Set(items.value.map((i) => i.location.warehouse))])
const warehouseCounts = computed(() =>
  warehouses.value.map((w) => ({
    name: w,
    count: items.value.filter((i) => i.location.warehouse === w).length,
    avg: (() => {
      const list = items.value.filter((i) => i.location.warehouse === w)
      return list.length ? Math.round(list.reduce((s, i) => s + i.freshness, 0) / list.length) : 0
    })(),
  }))
)

const recent = computed(() =>
  items.value.filter((i) => !query.value || i.name.includes(query.value)).slice(0, 8)
)

// ── ถามสมองเพชร ──────────────────────────────────────────
const question = ref('')
const asking = ref(false)
const answer = ref<{ answer: string; facts: string[] } | null>(null)
async function ask() {
  if (!question.value.trim()) return
  asking.value = true
  try {
    answer.value = await $fetch('/api/brain/ask', { method: 'POST', body: { question: question.value } })
  } finally {
    asking.value = false
  }
}


function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'เมื่อสักครู่'
  if (s < 3600) return `${Math.floor(s / 60)} นาทีที่แล้ว`
  if (s < 86400) return `${Math.floor(s / 3600)} ชม.ที่แล้ว`
  return `${Math.floor(s / 86400)} วันที่แล้ว`
}
</script>

<template>
  <div>
    <header class="row-between" style="margin-bottom:22px; flex-wrap:wrap; gap:14px">
      <div>
        <h1 class="page-title">แดชบอร์ดคลังของ</h1>
        <p class="muted" style="margin:4px 0 0">
          ภาพรวมทั้ง {{ warehouses.length }} คลัง · อัปเดต real-time
          <span v-if="connected" style="color:var(--emerald)">● live</span>
        </p>
      </div>
      <div class="row">
        <NuxtLink to="/capture" class="btn btn-primary">📸 ถ่ายรูปเข้าคลัง</NuxtLink>
        <NuxtLink to="/brain" class="btn">💎 สถานะสมอง</NuxtLink>
      </div>
    </header>

    <!-- แจ้งเตือนของใกล้หมดอายุ -->
    <div v-if="expiringSoon.length" class="alert-card">
      <div class="row" style="align-items:flex-start; gap:10px">
        <span style="font-size:20px">⏰</span>
        <div style="flex:1">
          <div style="font-weight:800; font-size:14px">ต้องจัดการ {{ expiringSoon.length }} รายการ</div>
          <div class="small" style="color:#fdba74">
            {{ expiringSoon.slice(0, 3).map((i) => i.name).join(' · ') }}{{ expiringSoon.length > 3 ? ` และอีก ${expiringSoon.length - 3}` : '' }}
          </div>
        </div>
        <NuxtLink to="/inventory?status=expiring" class="btn small alert-btn">ดูทั้งหมด</NuxtLink>
      </div>
    </div>

    <!-- Stats -->
    <div class="grid grid-4 stats" style="margin-bottom:18px">
      <StatCard icon="📦" label="รายการทั้งหมด" :value="totalItems" :sub="`${totalUnits} ชิ้นรวม`" />
      <StatCard icon="🌱" label="ความสดเฉลี่ย" :value="`${avgFreshness}%`" sub="ใหม่ = 100%" />
      <StatCard icon="⏰" label="ใกล้/หมดอายุ" :value="expiringSoon.length" sub="ต้องจัดการ" accent="#f87171" />
      <StatCard icon="🗄️" label="คลัง/สถานที่" :value="warehouses.length" sub="บ้าน · ออฟฟิศ · คลังสินค้า" />
    </div>

    <div class="layout">
      <div>
        <!-- Brain lobes -->
        <section class="card" style="margin-bottom:18px">
          <div class="row-between" style="margin-bottom:14px">
            <h2 class="section-title">💎 สมองเพชร — Multi-Brain</h2>
            <NuxtLink to="/brain" class="small">ดูทั้งหมด →</NuxtLink>
          </div>
          <div class="brains">
            <div v-for="b in brains" :key="b.id" class="brain-tile" :style="{ borderColor: b.status === 'online' ? b.color : 'var(--border)' }">
              <div class="brain-emoji">{{ b.emoji }}</div>
              <div class="brain-short">{{ b.shortLabel }}</div>
              <div class="brain-stat faint">{{ b.stat }}</div>
              <span class="live-dot" :style="{ background: b.color }" />
            </div>
          </div>
        </section>

        <!-- Warehouse breakdown -->
        <section class="card" style="margin-bottom:18px">
          <h2 class="section-title" style="margin-bottom:14px">🗄️ ตามสถานที่เก็บ</h2>
          <div v-for="w in warehouseCounts" :key="w.name" class="wh-row">
            <div style="min-width:110px; font-weight:700">{{ w.name }}</div>
            <div class="progress-track" style="flex:1">
              <div class="progress-fill" :style="{ width: `${(w.count / Math.max(1, totalItems)) * 100}%`, background: w.avg >= 70 ? 'var(--emerald)' : w.avg >= 40 ? 'var(--amber)' : 'var(--orange)' }" />
            </div>
            <div class="small muted" style="width:110px; text-align:right">{{ w.count }} รายการ · {{ w.avg }}%</div>
          </div>
        </section>

        <!-- Recent items -->
        <section>
          <div class="row-between" style="margin-bottom:12px">
            <h2 class="section-title">📦 เข้าคลังล่าสุด</h2>
            <input v-model="query" class="input" style="max-width:220px" placeholder="ค้นหา…" />
          </div>
          <div class="grid grid-3">
            <ItemCard v-for="it in recent" :key="it.id" :item="it" />
          </div>
          <div v-if="!recent.length" class="card muted" style="text-align:center; padding:40px">
            ยังไม่มีของในคลัง — <NuxtLink to="/capture">เริ่มถ่ายรูป</NuxtLink>
          </div>
          <div style="margin-top:12px; text-align:center">
            <NuxtLink to="/inventory" class="btn">ดูคลังทั้งหมด ({{ totalItems }}) →</NuxtLink>
          </div>
        </section>
      </div>

      <aside>
        <!-- Ask Diamond Brain -->
        <section class="card" style="margin-bottom:18px">
          <h2 class="section-title" style="margin-bottom:10px">💎 ถามสมองเพชร</h2>
          <div class="row" style="gap:8px">
            <input v-model="question" class="input" placeholder="เช่น อะไรใกล้วันหมดอายุ?" @keyup.enter="ask" />
            <button class="btn btn-primary" :disabled="asking" @click="ask">{{ asking ? '…' : 'ถาม' }}</button>
          </div>
          <div v-if="answer" class="answer-box">
            <div style="font-weight:700">{{ answer.answer }}</div>
            <ul v-if="answer.facts.length" class="facts">
              <li v-for="(f, i) in answer.facts.slice(0, 8)" :key="i">{{ f }}</li>
            </ul>
          </div>
          <div class="small faint" style="margin-top:10px">
            ลองถาม: "อะไรอยู่ไหน" · "ใกล้วันหมดอายุ" · "สรุปคลัง"
          </div>
        </section>

        <!-- Activity feed real-time -->
        <section class="card">
          <div class="row" style="margin-bottom:12px">
            <h2 class="section-title">⚡ สมองกำลังทำอะไร</h2>
            <span class="live-dot" :class="{ off: !connected }" />
          </div>
          <div class="feed">
            <div v-for="a in activity" :key="a.id" class="feed-item new-item">
              <span class="feed-dot" :style="{ background: brains.find((b) => b.id === a.brain)?.color ?? 'var(--text-faint)' }" />
              <div>
                <div class="small">{{ a.text }}</div>
                <div class="faint" style="font-size:11px">{{ timeAgo(a.at) }} · {{ a.brain }}</div>
              </div>
            </div>
            <div v-if="!activity.length" class="faint small">รอเหตุการณ์จากสมอง…</div>
          </div>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.page-title { font-size: 27px; font-weight: 800; margin: 0; }
.alert-card {
  background: #2b170d; border: 1px solid #7c2d12; border-radius: 12px;
  padding: 12px 14px; margin-bottom: 14px;
}
.alert-btn { border-color: #9a3412; color: #fdba74; background: #3b1d0a; flex-shrink: 0; }
@media (max-width: 640px) {
  .alert-card .row { flex-wrap: wrap; }
  .alert-btn { width: 100%; }
}
.section-title { font-size: 16px; font-weight: 700; margin: 0; }
.layout { display: grid; grid-template-columns: 1fr 340px; gap: 18px; align-items: start; }
@media (max-width: 1100px) { .layout { grid-template-columns: 1fr; } }
@media (max-width: 640px) {
  .stats { grid-template-columns: 1fr 1fr !important; gap: 10px; }
  .stats :deep(.stat-value) { font-size: 22px; }
  .stats :deep(.stat-icon) { width: 38px; height: 38px; font-size: 19px; }
  .brains { grid-template-columns: repeat(3, 1fr) !important; }
  .brain-emoji { font-size: 22px; }
  .brain-short { font-size: 11px; }
  .brain-stat { font-size: 9.5px; }
  .section-title { font-size: 15px; }
  .grid-3 { grid-template-columns: repeat(2, 1fr) !important; gap: 10px; }
  .answer-box { font-size: 14px; }
}
.brains { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
@media (max-width: 1100px) { .brains { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 640px) { .brains { grid-template-columns: repeat(2, 1fr); } }
.brain-tile {
  position: relative; background: var(--bg-2); border: 1px solid var(--border);
  border-radius: 12px; padding: 12px 10px; text-align: center;
}
.brain-tile .live-dot { position: absolute; top: 8px; right: 8px; width: 7px; height: 7px; }
.brain-emoji { font-size: 26px; }
.brain-short { font-weight: 700; font-size: 12px; margin-top: 4px; }
.brain-stat { font-size: 10px; margin-top: 2px; line-height: 1.3; }
.wh-row { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.answer-box {
  margin-top: 12px; padding: 12px; border-radius: 10px;
  background: var(--bg-2); border: 1px solid var(--border-2);
}
.facts { margin: 8px 0 0; padding-left: 18px; font-size: 13px; color: var(--text-dim); }
.facts li { margin-bottom: 3px; }
.feed { display: flex; flex-direction: column; gap: 10px; max-height: 380px; overflow-y: auto; }
.feed-item { display: flex; gap: 9px; align-items: flex-start; }
.feed-dot { width: 7px; height: 7px; border-radius: 50%; margin-top: 6px; flex-shrink: 0; }
</style>
