<script setup lang="ts">
import type { BrainLobe, ActivityEntry, LocationTree } from '#shared/types'

useHead({ title: 'สมองเพชร — StockWay' })

const { data: statusData, refresh: loadStatus } = await useAsyncData('brain-page-status', () =>
  $fetch<{ brains: BrainLobe[]; activity: ActivityEntry[] }>('/api/brain/status')
)
const { data: locData, refresh: loadLocations } = await useAsyncData('brain-page-locations', () =>
  $fetch<{ locations: LocationTree[] }>('/api/locations')
)

const brains = computed(() => statusData.value?.brains ?? [])
const locations = computed(() => locData.value?.locations ?? [])
const activity = ref<ActivityEntry[]>(statusData.value?.activity ?? [])
watch(statusData, (v) => {
  if (v?.activity?.length) activity.value = v.activity
})

const { on } = useRealtime()
on('activity', ({ data }) => {
  activity.value = [data.entry, ...activity.value].slice(0, 40)
  loadStatus()
  loadLocations()
})
on('item:created', () => { loadStatus(); loadLocations() })
on('item:updated', () => { loadStatus(); loadLocations() })
on('item:deleted', () => { loadStatus(); loadLocations() })

function timeAgo(iso: string | null) {
  if (!iso) return 'ยังไม่มีกิจกรรม'
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'เมื่อสักครู่'
  if (s < 3600) return `${Math.floor(s / 60)} นาทีที่แล้ว`
  if (s < 86400) return `${Math.floor(s / 3600)} ชม.ที่แล้ว`
  return `${Math.floor(s / 86400)} วันที่แล้ว`
}

const question = ref('')
const answer = ref<{ answer: string; facts: string[] } | null>(null)
const asking = ref(false)
async function ask() {
  if (!question.value.trim()) return
  asking.value = true
  try {
    answer.value = await $fetch('/api/brain/ask', { method: 'POST', body: { question: question.value } })
  } finally {
    asking.value = false
  }
}
</script>

<template>
  <div>
    <header style="margin-bottom:20px">
      <h1 class="page-title">💎 สมองเพชร — Diamond Multi-Brain</h1>
      <p class="muted" style="margin:4px 0 0">
        สถาปัตยกรรม L0–L5 · ทุกสมองทำงานพร้อมกันและแชร์คลังความจำเดียวกัน
      </p>
    </header>

    <div class="layer-strip">
      <span v-for="l in ['L0 Sync', 'L1 Vault', 'L2 Retrieval', 'L3 Surface', 'L4 Client UI', 'L5 Domain Shell']" :key="l" class="chip">{{ l }}</span>
    </div>

    <div class="brain-grid">
      <div v-for="b in brains" :key="b.id" class="card lobe" :style="{ borderColor: b.color }">
        <div class="row-between">
          <div class="lobe-emoji">{{ b.emoji }}</div>
          <span class="chip" :style="{ color: b.color, borderColor: b.color }">● {{ b.status === 'online' ? 'ออนไลน์' : b.status }}</span>
        </div>
        <div class="lobe-label">{{ b.label }}</div>
        <p class="small muted" style="margin:6px 0">{{ b.role }}</p>
        <div class="lobe-stat" :style="{ color: b.color }">{{ b.stat }}</div>
        <div class="small faint">กิจกรรมล่าสุด: {{ timeAgo(b.lastActive) }}</div>
      </div>
    </div>

    <div class="layout">
      <section class="card">
        <h2 class="section-title" style="margin-bottom:12px">📍 แผนที่ตำแหน่ง (Location Brain)</h2>
        <div v-for="w in locations" :key="w.warehouse" class="loc-wh">
          <div class="loc-wh-name">🗄️ {{ w.warehouse }}</div>
          <div v-for="(z, zoneName) in w.zones" :key="zoneName" class="loc-zone">
            <div class="small" style="font-weight:700">📂 {{ zoneName }}</div>
            <div v-for="(boxes, shelfName) in z.shelves" :key="shelfName" class="loc-shelf">
              <span class="small muted">ชั้น {{ shelfName }}:</span>
              <span v-for="box in boxes" :key="box" class="chip">📦 {{ box }}</span>
            </div>
          </div>
        </div>
        <div v-if="!locations.length" class="faint small">ยังไม่มีตำแหน่ง — เพิ่มของก่อน</div>
      </section>

      <aside>
        <section class="card" style="margin-bottom:18px">
          <h2 class="section-title" style="margin-bottom:10px">💎 ถามสมองเพชร</h2>
          <div class="row" style="gap:8px">
            <input v-model="question" class="input" placeholder="เช่น มีอะไรใกล้หมดอายุ" @keyup.enter="ask" />
            <button class="btn btn-primary" :disabled="asking" @click="ask">ถาม</button>
          </div>
          <div v-if="answer" class="answer-box">
            <div style="font-weight:700">{{ answer.answer }}</div>
            <ul v-if="answer.facts.length" class="facts">
              <li v-for="(f, i) in answer.facts.slice(0, 10)" :key="i">{{ f }}</li>
            </ul>
          </div>
        </section>

        <section class="card">
          <h2 class="section-title" style="margin-bottom:12px">⚡ ลำดับกิจกรรมของสมอง</h2>
          <div class="feed">
            <div v-for="a in activity" :key="a.id" class="feed-item">
              <span class="feed-dot" :style="{ background: brains.find((b) => b.id === a.brain)?.color ?? 'var(--text-faint)' }" />
              <div>
                <div class="small">{{ a.text }}</div>
                <div class="faint" style="font-size:11px">{{ timeAgo(a.at) }} · {{ a.brain }}</div>
              </div>
            </div>
          </div>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.page-title { font-size: 27px; font-weight: 800; margin: 0; }
.section-title { font-size: 16px; font-weight: 700; margin: 0; }
.layer-strip { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
.brain-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 18px; }
@media (max-width: 1000px) { .brain-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 640px) { .brain-grid { grid-template-columns: 1fr; } }
.lobe-emoji { font-size: 30px; }
.lobe-label { font-weight: 800; margin-top: 10px; font-size: 15px; }
.lobe-stat { font-weight: 700; font-size: 13px; margin: 8px 0 4px; }
.layout { display: grid; grid-template-columns: 1fr 340px; gap: 18px; align-items: start; }
@media (max-width: 1000px) { .layout { grid-template-columns: 1fr; } }
.loc-wh { margin-bottom: 16px; padding-bottom: 14px; border-bottom: 1px solid var(--border); }
.loc-wh:last-child { border: none; }
.loc-wh-name { font-weight: 800; font-size: 15px; margin-bottom: 8px; }
.loc-zone { margin-bottom: 10px; }
.loc-shelf { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 6px 0 0 6px; }
.answer-box { margin-top: 12px; padding: 12px; border-radius: 10px; background: var(--bg-2); border: 1px solid var(--border-2); }
.facts { margin: 8px 0 0; padding-left: 18px; font-size: 13px; color: var(--text-dim); }
.feed { display: flex; flex-direction: column; gap: 10px; max-height: 420px; overflow-y: auto; }
.feed-item { display: flex; gap: 9px; align-items: flex-start; }
.feed-dot { width: 7px; height: 7px; border-radius: 50%; margin-top: 6px; flex-shrink: 0; }
</style>
