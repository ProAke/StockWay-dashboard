<script setup lang="ts">
const props = defineProps<{ freshness: number; size?: number }>()
const size = computed(() => props.size ?? 56)
const r = computed(() => (size.value - 10) / 2)
const c = computed(() => 2 * Math.PI * r.value)
const offset = computed(() => c.value - (props.freshness / 100) * c.value)

const color = computed(() => {
  if (props.freshness >= 70) return '#34d399'
  if (props.freshness >= 40) return '#fbbf24'
  if (props.freshness >= 15) return '#fb923c'
  return '#f87171'
})
</script>

<template>
  <div class="ring" :style="{ width: `${size}px`, height: `${size}px` }" :title="`ความสด ${freshness}%`">
    <svg :width="size" :height="size">
      <circle :cx="size / 2" :cy="size / 2" :r="r" fill="none" stroke="#22303f" stroke-width="5" />
      <circle
        :cx="size / 2" :cy="size / 2" :r="r" fill="none"
        :stroke="color" stroke-width="5" stroke-linecap="round"
        :stroke-dasharray="c" :stroke-dashoffset="offset"
        :transform="`rotate(-90 ${size / 2} ${size / 2})`"
        style="transition: stroke-dashoffset .5s ease"
      />
    </svg>
    <div class="ring-label" :style="{ color }">
      {{ freshness }}<span class="ring-pct">%</span>
    </div>
  </div>
</template>

<style scoped>
.ring { position: relative; flex-shrink: 0; }
.ring-label {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  font-weight: 800; font-size: 15px;
}
.ring-pct { font-size: 10px; margin-left: 1px; }
</style>
