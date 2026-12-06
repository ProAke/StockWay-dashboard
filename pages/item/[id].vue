<script setup lang="ts">
import type { ItemView, ItemLocation } from '#shared/types'
import { STATUS_META } from '#shared/status'

const route = useRoute()
const id = String(route.params.id)
const item = ref<ItemView | null>(null)
const notFound = ref(false)

async function load() {
  try {
    item.value = await $fetch<ItemView>(`/api/items/${id}`)
  } catch {
    notFound.value = true
  }
}
await load()

useHead(() => ({ title: item.value ? `${item.value.name} — StockWay` : 'ไม่พบรายการ' }))

const { on } = useRealtime()
on('item:updated', ({ data }) => {
  if (data.item?.id === id) load()
})

const { move, remove } = useInventory()

// ── ย้ายตำแหน่ง ─────────────────────────────────────────
const moveTo = reactive<ItemLocation>({ warehouse: '', zone: '', shelf: '', box: '' })
const moveNote = ref('')
const showMove = ref(false)
function openMove() {
  if (!item.value) return
  Object.assign(moveTo, item.value.location)
  moveNote.value = ''
  showMove.value = true
}
async function submitMove() {
  if (!item.value) return
  item.value = await move(item.value.id, { ...moveTo }, moveNote.value)
  showMove.value = false
}

async function del() {
  if (!item.value) return
  await remove(item.value.id)
  await navigateTo('/inventory')
}

function fmt(iso: string) {
  return new Date(iso).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })
}

const statusMeta = computed(() => (item.value ? STATUS_META[item.value.status] : null))
</script>

<template>
  <div v-if="notFound" class="card" style="text-align:center; padding:50px">
    <div style="font-size:40px">🔍</div>
    <h2>ไม่พบรายการนี้</h2>
    <NuxtLink to="/inventory" class="btn">กลับไปคลัง</NuxtLink>
  </div>

  <div v-else-if="item">
    <div class="row" style="margin-bottom:16px">
      <NuxtLink to="/inventory" class="small">← กลับไปคลัง</NuxtLink>
    </div>

    <div class="detail">
      <section class="card">
        <img v-if="item.photo" :src="item.photo" class="photo" :alt="item.name" />
        <div class="row" style="margin-top:14px; gap:10px">
          <FreshnessRing :freshness="item.freshness" :size="80" />
          <div>
            <span class="pill-status" :class="`pill-${item.status}`">{{ statusMeta?.label }}</span>
            <div class="small muted" style="margin-top:4px">อายุ {{ item.ageDays }} วัน</div>
          </div>
        </div>
        <div class="row" style="margin-top:14px">
          <button class="btn" @click="openMove">📍 ย้ายตำแหน่ง</button>
          <button class="btn btn-danger" @click="del">🗑 ลบ</button>
        </div>
      </section>

      <section>
        <div class="card" style="margin-bottom:14px">
          <h1 class="name">{{ item.name }}</h1>
          <p class="muted" style="margin:4px 0 0">{{ item.category }} · {{ item.quantity }} {{ item.unit }}</p>

          <div class="grid grid-2" style="margin-top:16px">
            <div>
              <div class="faint small">📍 ตำแหน่งปัจจุบัน</div>
              <div style="font-weight:700">{{ item.location.warehouse }}</div>
              <div class="small muted">{{ item.location.zone }} > {{ item.location.shelf }}</div>
              <div class="small">📦 {{ item.location.box }}</div>
            </div>
            <div>
              <div class="faint small">⏰ วันหมดอายุ</div>
              <div v-if="item.daysToExpiry !== null" style="font-weight:700" :style="item.daysToExpiry < 0 ? { color: 'var(--red)' } : {}">
                {{ item.daysToExpiry < 0 ? `หมดอายุแล้ว ${-item.daysToExpiry} วัน` : `อีก ${item.daysToExpiry} วัน` }}
              </div>
              <div v-else class="muted">ไม่มีวันหมดอายุ</div>
              <div class="small muted">{{ item.expiryDate ?? '—' }}</div>
            </div>
          </div>

          <div class="row small" style="margin-top:14px; flex-wrap:wrap">
            <span v-for="t in item.tags" :key="t" class="chip">#{{ t }}</span>
          </div>

          <p v-if="item.notes" class="small muted" style="margin-top:12px">📝 {{ item.notes }}</p>

          <div class="small faint" style="margin-top:14px">
            ระบุโดย {{ item.identifiedBy }} · มั่นใจ {{ Math.round(item.confidence * 100) }}% · เข้าคลัง {{ fmt(item.createdAt) }}
          </div>
        </div>

        <div class="card">
          <h2 class="section-title" style="margin-bottom:12px">🧾 Memory Brain — ประวัติการเคลื่อนย้าย</h2>
          <div class="timeline">
            <div v-for="(h, i) in [...item.history].reverse()" :key="i" class="tl-item">
              <div class="tl-dot" :class="{ current: i === 0 }" />
              <div>
                <div style="font-weight:700; font-size:13px">
                  {{ h.location.warehouse }} > {{ h.location.zone }} > {{ h.location.shelf }} > {{ h.location.box }}
                  <span v-if="i === 0" class="chip" style="color:var(--emerald); border-color:var(--emerald)">ตอนนี้</span>
                </div>
                <div class="small muted">{{ h.note }}</div>
                <div class="faint" style="font-size:11px">{{ fmt(h.at) }} · {{ h.by }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="card" style="margin-top:14px">
          <h2 class="section-title" style="margin-bottom:10px">🔗 Synapses (ความเชื่อมโยง)</h2>
          <div class="row" style="flex-wrap:wrap">
            <span v-for="(s, i) in item.synapses" :key="i" class="chip">
              {{ s.rel }} → {{ s.to }}
            </span>
          </div>
        </div>
      </section>
    </div>

    <div v-if="showMove" class="overlay" @click.self="showMove = false">
      <div class="card modal">
        <h3 style="margin-top:0">📍 ย้าย "{{ item.name }}"</h3>
        <label class="small muted">คลัง / สถานที่</label>
        <input v-model="moveTo.warehouse" class="input" />
        <div class="grid grid-2" style="margin-top:10px">
          <div><label class="small muted">โซน</label><input v-model="moveTo.zone" class="input" /></div>
          <div><label class="small muted">ชั้น / แถว</label><input v-model="moveTo.shelf" class="input" /></div>
        </div>
        <label class="small muted" style="display:block; margin-top:10px">กล่อง</label>
        <input v-model="moveTo.box" class="input" />
        <label class="small muted" style="display:block; margin-top:10px">บันทึก</label>
        <input v-model="moveNote" class="input" placeholder="เช่น ย้ายไปห้องนอน" />
        <div class="row" style="justify-content:flex-end; margin-top:16px">
          <button class="btn" @click="showMove = false">ยกเลิก</button>
          <button class="btn btn-primary" @click="submitMove">ย้าย</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail { display: grid; grid-template-columns: 340px 1fr; gap: 18px; align-items: start; }
@media (max-width: 900px) { .detail { grid-template-columns: 1fr; } }
.photo { width: 100%; aspect-ratio: 4/3; object-fit: cover; border-radius: 12px; border: 1px solid var(--border); background: var(--bg-2); }
.name { font-size: 26px; font-weight: 800; margin: 0; }
.section-title { font-size: 16px; font-weight: 700; margin: 0; }
.timeline { display: flex; flex-direction: column; gap: 14px; }
.tl-item { display: flex; gap: 12px; align-items: flex-start; }
.tl-dot { width: 11px; height: 11px; border-radius: 50%; background: var(--border-2); margin-top: 5px; flex-shrink: 0; }
.tl-dot.current { background: var(--emerald); }
.overlay { position: fixed; inset: 0; background: rgba(3,6,10,.72); display: grid; place-items: center; z-index: 50; padding: 20px; }
.modal { width: 100%; max-width: 440px; }
</style>
