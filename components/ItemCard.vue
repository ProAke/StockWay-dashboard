<script setup lang="ts">
import type { ItemView } from '#shared/types'
import { STATUS_META } from '#shared/status'

const props = defineProps<{ item: ItemView; flash?: boolean }>()

const statusMeta = computed(() => STATUS_META[props.item.status])

function fmtDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>

<template>
  <NuxtLink :to="`/item/${item.id}`" class="card item-card" :class="{ flash }">
    <div class="row-between" style="align-items:flex-start">
      <div class="thumb">
        <img v-if="item.photo" :src="item.photo" :alt="item.name" />
        <span v-else class="thumb-empty">📦</span>
      </div>
      <span class="pill-status" :class="`pill-${item.status}`">{{ statusMeta.label }}</span>
    </div>

    <div class="item-name">{{ item.name }}</div>
    <div class="small muted">
      {{ item.category }} · {{ item.quantity }} {{ item.unit }}
    </div>

    <div class="row small muted" style="margin-top:8px">
      <span>📍 {{ item.location.warehouse }} > {{ item.location.zone }}</span>
    </div>
    <div class="small faint">{{ item.location.shelf }} > {{ item.location.box }}</div>

    <div class="row-between" style="margin-top:12px">
      <FreshnessRing :freshness="item.freshness" :size="52" />
      <div style="text-align:right">
        <div v-if="item.daysToExpiry !== null" class="small" :class="item.daysToExpiry < 0 ? '' : 'muted'" :style="item.daysToExpiry < 0 ? { color: 'var(--red)' } : {}">
          ⏰ {{ item.daysToExpiry < 0 ? `หมดอายุแล้ว ${-item.daysToExpiry} วัน` : `หมดอายุใน ${item.daysToExpiry} วัน` }}
        </div>
        <div class="small faint">เข้าคลัง {{ fmtDate(item.createdAt) }}</div>
      </div>
    </div>
  </NuxtLink>
</template>

<style scoped>
.item-card { display: block; color: inherit; transition: border-color .15s, transform .1s; }
.item-card:hover { border-color: var(--border-2); text-decoration: none; transform: translateY(-2px); }
.thumb {
  width: 64px; height: 48px; border-radius: 10px; overflow: hidden;
  background: var(--bg-2); border: 1px solid var(--border);
  display: grid; place-items: center; font-size: 26px; flex-shrink: 0;
}
.thumb img { width: 100%; height: 100%; object-fit: cover; }
.item-name { font-size: 17px; font-weight: 700; margin-top: 12px; }
</style>
