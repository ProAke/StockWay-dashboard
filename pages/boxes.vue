<script setup lang="ts">
import type { ItemView } from '#shared/types'

useHead({ title: 'กล่องทั้งหมด — StockWay' })

const { items, refresh } = useInventory()
const router = useRouter()

onMounted(() => {
  if (!items.value.length) refresh().catch(() => undefined)
})

interface BoxGroup {
  box: string
  zone: string
  shelf: string
  warehouse: string
  items: ItemView[]
  units: number
}

const boxes = computed<BoxGroup[]>(() => {
  const map = new Map<string, BoxGroup>()
  for (const it of items.value) {
    const key = it.location.box || 'ไม่มีกล่อง'
    if (!map.has(key)) {
      map.set(key, {
        box: key,
        zone: it.location.zone,
        shelf: it.location.shelf,
        warehouse: it.location.warehouse,
        items: [],
        units: 0,
      })
    }
    const g = map.get(key)!
    g.items.push(it)
    g.units += it.quantity
  }
  return [...map.values()].sort((a, b) => {
    const na = Number(a.box.replace(/\D/g, ''))
    const nb = Number(b.box.replace(/\D/g, ''))
    if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb
    return a.box.localeCompare(b.box, 'th')
  })
})

const q = ref('')
const filtered = computed(() =>
  boxes.value.filter(
    (b) =>
      !q.value ||
      b.box.toLowerCase().includes(q.value.toLowerCase()) ||
      b.items.some((i) => i.name.toLowerCase().includes(q.value.toLowerCase()))
  )
)

function askBox(box: string) {
  router.push({ path: '/', query: { ask: `${box} มีอะไร` } })
}

const totalUnits = computed(() => items.value.reduce((s, i) => s + i.quantity, 0))
const emptyish = computed(() => boxes.value.filter((b) => b.items.length <= 1).length)
</script>

<template>
  <div>
    <header class="row-between" style="margin-bottom:16px; flex-wrap:wrap; gap:10px">
      <div>
        <h1 class="page-title">🗃️ กล่องทั้งหมด</h1>
        <p class="muted small" style="margin:4px 0 0">
          {{ boxes.length }} กล่อง · {{ items.length }} รายการ · {{ totalUnits }} ชิ้น
          <span v-if="emptyish"> · {{ emptyish }} กล่องมีของน้อย</span>
        </p>
      </div>
      <input v-model="q" class="input" style="max-width:220px" placeholder="🔍 หากล่องหรือของ…" />
    </header>

    <div v-if="filtered.length" class="box-grid">
      <button v-for="b in filtered" :key="b.box" class="card box-card" @click="askBox(b.box)">
        <div class="row-between" style="align-items:flex-start">
          <div class="box-icon">🗃️</div>
          <span class="chip" :style="b.items.length > 3 ? { color: 'var(--amber)', borderColor: '#713f12' } : {}">
            {{ b.items.length }} รายการ
          </span>
        </div>
        <div class="box-name">{{ b.box }}</div>
        <div class="small faint">{{ b.warehouse }} › {{ b.zone }} › {{ b.shelf }}</div>

        <div class="box-items">
          <span v-for="it in b.items.slice(0, 4)" :key="it.id" class="box-item">{{ it.name }}</span>
          <span v-if="b.items.length > 4" class="box-more">+{{ b.items.length - 4 }}</span>
        </div>

        <div class="box-foot">
          <span class="small muted">{{ b.units }} ชิ้น</span>
          <span class="small" style="color:var(--cyan)">ถามสมอง →</span>
        </div>
      </button>
    </div>

    <div v-else class="card" style="text-align:center; padding:44px">
      <div style="font-size:38px">📦</div>
      <p class="muted">{{ q ? 'ไม่พบกล่องที่ค้นหา' : 'ยังไม่มีกล่องในคลัง' }}</p>
      <NuxtLink to="/" class="btn btn-primary">💬 ไปพูดกับสมอง</NuxtLink>
    </div>

    <p class="small faint" style="margin-top:16px; text-align:center">
      💡 แตะที่กล่องเพื่อถามสมองว่า “กล่องนี้มีอะไร” — หรือพูดว่า <b>“ย้าย…ไปกล่อง 5”</b>
    </p>
  </div>
</template>

<style scoped>
.page-title { font-size: 24px; font-weight: 800; margin: 0; }
.box-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
@media (max-width: 980px) { .box-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 560px) { .box-grid { grid-template-columns: 1fr; } }
.box-card {
  text-align: left; cursor: pointer; color: inherit; font-family: inherit;
  display: flex; flex-direction: column; gap: 4px;
  transition: border-color .15s, transform .1s;
}
.box-card:hover { border-color: var(--cyan); transform: translateY(-2px); }
.box-icon {
  width: 42px; height: 42px; border-radius: 11px; background: var(--bg-2);
  border: 1px solid var(--border-2); display: grid; place-items: center; font-size: 21px;
}
.box-name { font-size: 17px; font-weight: 800; margin-top: 8px; }
.box-items { display: flex; flex-wrap: wrap; gap: 5px; margin: 10px 0 12px; }
.box-item {
  font-size: 11.5px; padding: 3px 9px; border-radius: 999px;
  background: var(--bg-2); border: 1px solid var(--border); color: var(--text-dim);
  max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.box-more { font-size: 11.5px; padding: 3px 9px; color: var(--cyan); }
.box-foot {
  display: flex; justify-content: space-between; align-items: center;
  border-top: 1px solid var(--border); padding-top: 10px; margin-top: auto;
}
</style>
