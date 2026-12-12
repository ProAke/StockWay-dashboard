<script setup lang="ts">
import type { ItemView, ItemLocation } from '#shared/types'

useHead({ title: 'คลังของ — StockWay' })

const { items, loaded, refresh, move, remove } = useInventory()
const router = useRouter()
const route = useRoute()

const q = ref('')
const category = ref('')
const warehouse = ref('')
const status = ref(String(route.query.status ?? ''))
const sort = ref('newest')

const { data } = await useAsyncData('inventory-page', () => $fetch<{ items: ItemView[] }>('/api/items'))
if (data.value) items.value = data.value.items

const categories = computed(() => [...new Set(items.value.map((i) => i.category))])
const warehouses = computed(() => [...new Set(items.value.map((i) => i.location.warehouse))])

const filtered = computed(() => {
  let list = items.value.filter((i) => {
    if (q.value && !`${i.name} ${i.tags.join(' ')} ${i.location.box}`.toLowerCase().includes(q.value.toLowerCase())) return false
    if (category.value && i.category !== category.value) return false
    if (warehouse.value && i.location.warehouse !== warehouse.value) return false
    if (status.value && i.status !== status.value) return false
    return true
  })
  if (sort.value === 'freshness-asc') list = [...list].sort((a, b) => a.freshness - b.freshness)
  else if (sort.value === 'freshness-desc') list = [...list].sort((a, b) => b.freshness - a.freshness)
  else if (sort.value === 'expiry') list = [...list].sort((a, b) => (a.daysToExpiry ?? 99999) - (b.daysToExpiry ?? 99999))
  else if (sort.value === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'th'))
  return list
})

// ── modal ย้ายตำแหน่ง ─────────────────────────────────────
const moving = ref<ItemView | null>(null)
const moveTo = reactive<ItemLocation>({ warehouse: '', zone: '', shelf: '', box: '' })
const moveNote = ref('')

function openMove(item: ItemView) {
  moving.value = item
  Object.assign(moveTo, item.location)
  moveNote.value = ''
}

async function submitMove() {
  if (!moving.value) return
  await move(moving.value.id, { ...moveTo }, moveNote.value)
  moving.value = null
}

const removing = ref<ItemView | null>(null)
async function confirmRemove() {
  if (!removing.value) return
  await remove(removing.value.id)
  removing.value = null
}
</script>

<template>
  <div>
    <header class="row-between" style="margin-bottom:20px; flex-wrap:wrap; gap:12px">
      <div>
        <h1 class="page-title">📦 คลังของทั้งหมด</h1>
        <p class="muted" style="margin:4px 0 0">
          {{ filtered.length }} / {{ items.length }} รายการ · real-time
          <br /><span class="small faint">💡 อยากย้ายหรือหาของเร็ว ๆ — พูดกับสมองได้เลย</span>
        </p>
      </div>
      <div class="row" style="gap:8px">
        <NuxtLink to="/" class="btn btn-primary">💬 พูดกับสมอง</NuxtLink>
        <NuxtLink to="/boxes" class="btn">🗃️ กล่อง</NuxtLink>
      </div>
    </header>

    <!-- Filters -->
    <div class="card filters">
      <input v-model="q" class="input" placeholder="🔍 ค้นหาชื่อ แท็ก หรือกล่อง…" />
      <select v-model="category" class="input">
        <option value="">ทุกหมวดหมู่</option>
        <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
      </select>
      <select v-model="warehouse" class="input">
        <option value="">ทุกสถานที่</option>
        <option v-for="w in warehouses" :key="w" :value="w">{{ w }}</option>
      </select>
      <select v-model="status" class="input">
        <option value="">ทุกสถานะ</option>
        <option value="fresh">ใหม่</option>
        <option value="aging">เริ่มเก่า</option>
        <option value="stale">เก่า</option>
        <option value="expiring">ใกล้หมดอายุ</option>
        <option value="expired">หมดอายุแล้ว</option>
      </select>
      <select v-model="sort" class="input">
        <option value="newest">ใหม่สุดก่อน</option>
        <option value="freshness-asc">ความสด น้อย→มาก</option>
        <option value="freshness-desc">ความสด มาก→น้อย</option>
        <option value="expiry">ใกล้วันหมดอายุก่อน</option>
        <option value="name">ชื่อ ก→ฮ</option>
      </select>
    </div>

    <div v-if="filtered.length" class="grid grid-3 items-grid">
      <div v-for="it in filtered" :key="it.id" class="wrap">
        <ItemCard :item="it" />
        <div class="actions">
          <button class="btn small" @click="openMove(it)">📍 ย้าย</button>
          <button class="btn btn-danger small" @click="removing = it">🗑</button>
        </div>
      </div>
    </div>
    <div v-else class="card muted" style="text-align:center; padding:50px">
      ไม่พบรายการที่ตรงเงื่อนไข
    </div>

    <!-- Move modal -->
    <div v-if="moving" class="overlay" @click.self="moving = null">
      <div class="card modal">
        <h3 style="margin-top:0">📍 ย้าย "{{ moving.name }}"</h3>
        <p class="small muted" style="margin-top:-6px">
          ตอนนี้อยู่: {{ moving.location.warehouse }} > {{ moving.location.zone }} > {{ moving.location.shelf }} > {{ moving.location.box }}
        </p>
        <label class="small muted">คลัง / สถานที่</label>
        <input v-model="moveTo.warehouse" class="input" list="wh-list" />
        <datalist id="wh-list">
          <option v-for="w in warehouses" :key="w" :value="w" />
        </datalist>
        <div class="grid grid-2" style="margin-top:10px">
          <div><label class="small muted">โซน</label><input v-model="moveTo.zone" class="input" /></div>
          <div><label class="small muted">ชั้น / แถว</label><input v-model="moveTo.shelf" class="input" /></div>
        </div>
        <label class="small muted" style="display:block; margin-top:10px">กล่อง / หีบห่อ</label>
        <input v-model="moveTo.box" class="input" />
        <label class="small muted" style="display:block; margin-top:10px">บันทึก</label>
        <input v-model="moveNote" class="input" placeholder="เช่น ย้ายไปห้องประชุม" />
        <div class="row" style="justify-content:flex-end; margin-top:16px">
          <button class="btn" @click="moving = null">ยกเลิก</button>
          <button class="btn btn-primary" @click="submitMove">ย้าย + จำประวัติ</button>
        </div>
      </div>
    </div>

    <!-- Delete modal -->
    <div v-if="removing" class="overlay" @click.self="removing = null">
      <div class="card modal">
        <h3 style="margin-top:0">🗑 ลบ "{{ removing.name }}"?</h3>
        <p class="muted small">ประวัติการเคลื่อนย้ายจะหายไปด้วย</p>
        <div class="row" style="justify-content:flex-end">
          <button class="btn" @click="removing = null">ยกเลิก</button>
          <button class="btn btn-danger" @click="confirmRemove">ลบ</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-title { font-size: 27px; font-weight: 800; margin: 0; }
.filters { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr; gap: 10px; margin-bottom: 18px; }
@media (max-width: 1100px) { .filters { grid-template-columns: 1fr 1fr; } }
@media (max-width: 640px) {
  .filters { grid-template-columns: 1fr; gap: 8px; }
  .filters .input { min-height: 42px; }
}
.wrap { position: relative; display: flex; flex-direction: column; }
@media (max-width: 640px) {
  .items-grid { grid-template-columns: 1fr 1fr !important; gap: 10px; }
  .items-grid :deep(.item-name) { font-size: 14px; }
  .items-grid :deep(.thumb) { width: 100%; height: 76px; }
  .items-grid :deep(.item-card) { padding: 10px; }
  .actions .btn { padding: 5px 8px; font-size: 12px; min-height: 34px; }
}
.actions { display: flex; gap: 8px; margin-top: 8px; }
.actions .btn { flex: 1; justify-content: center; padding: 6px 10px; font-size: 13px; }
.overlay {
  position: fixed; inset: 0; background: rgba(3, 6, 10, .72);
  display: grid; place-items: center; z-index: 50; padding: 20px;
}
.modal { width: 100%; max-width: 440px; }
</style>
