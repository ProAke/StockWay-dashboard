<script setup lang="ts">
defineProps<{ icon: string; label: string; value: string | number; sub?: string; accent?: string }>()
</script>

<template>
  <div class="card stat">
    <div class="stat-icon" :style="accent ? { borderColor: accent } : {}">{{ icon }}</div>
    <div>
      <div class="stat-value">{{ value }}</div>
      <div class="stat-label">{{ label }}</div>
      <div v-if="sub" class="stat-sub faint small">{{ sub }}</div>
    </div>
  </div>
</template>

<style scoped>
.stat { display: flex; align-items: center; gap: 14px; }
.stat-icon {
  width: 48px; height: 48px; border-radius: 12px; flex-shrink: 0;
  background: var(--bg-2); border: 1px solid var(--border-2);
  display: grid; place-items: center; font-size: 24px;
}
.stat-value { font-size: 26px; font-weight: 800; line-height: 1.1; }
.stat-label { color: var(--text-dim); font-size: 13px; font-weight: 600; }
.stat-sub { margin-top: 2px; }
</style>
