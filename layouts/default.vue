<script setup lang="ts">
const { connected } = useRealtime()
const route = useRoute()

const nav = [
  { to: '/', label: 'แดชบอร์ด', icon: '📊' },
  { to: '/inventory', label: 'คลังของ', icon: '📦' },
  { to: '/capture', label: 'ถ่ายรูปเข้าคลัง', icon: '📸' },
  { to: '/brain', label: 'สมองเพชร', icon: '💎' },
]
</script>

<template>
  <div class="shell">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark">💎</div>
        <div>
          <div class="brand-name">StockWay</div>
          <div class="brand-sub">Diamond Multi-Brain</div>
        </div>
      </div>

      <nav class="nav">
        <NuxtLink
          v-for="n in nav"
          :key="n.to"
          :to="n.to"
          class="nav-item"
          :class="{ active: route.path === n.to }"
        >
          <span class="nav-icon">{{ n.icon }}</span>
          <span>{{ n.label }}</span>
        </NuxtLink>
      </nav>

      <div class="side-foot">
        <div class="row small">
          <span class="live-dot" :class="{ off: !connected }" />
          <span class="muted">{{ connected ? 'เชื่อมต่อ real-time แล้ว' : 'กำลังเชื่อมต่อ…' }}</span>
        </div>
        <div class="faint small" style="margin-top:6px">รันได้ทุก OS ผ่านเว็บเบราว์เซอร์</div>
      </div>
    </aside>

    <main class="main">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.shell { display: flex; min-height: 100vh; }
.sidebar {
  width: 240px; flex-shrink: 0;
  background: var(--bg-2);
  border-right: 1px solid var(--border);
  padding: 20px 14px;
  display: flex; flex-direction: column;
  position: sticky; top: 0; height: 100vh;
}
.brand { display: flex; align-items: center; gap: 12px; padding: 4px 8px 18px; }
.brand-mark {
  width: 44px; height: 44px; border-radius: 12px;
  background: var(--panel-2); border: 1px solid var(--border-2);
  display: grid; place-items: center; font-size: 24px;
}
.brand-name { font-size: 20px; font-weight: 800; letter-spacing: .3px; }
.brand-sub { font-size: 11px; color: var(--violet); font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
.nav { display: flex; flex-direction: column; gap: 4px; flex: 1; }
.nav-item {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 12px; border-radius: 10px;
  color: var(--text-dim); font-weight: 600;
  border: 1px solid transparent;
}
.nav-item:hover { background: var(--panel); color: var(--text); text-decoration: none; }
.nav-item.active { background: var(--panel-2); color: var(--text); border-color: var(--border-2); }
.nav-icon { font-size: 17px; }
.side-foot { border-top: 1px solid var(--border); padding-top: 14px; }
.main { flex: 1; padding: 26px 30px; max-width: 1280px; margin: 0 auto; width: 100%; }
@media (max-width: 820px) {
  .shell { flex-direction: column; }
  .sidebar { width: 100%; height: auto; position: static; flex-direction: row; flex-wrap: wrap; align-items: center; }
  .nav { flex-direction: row; flex-wrap: wrap; }
  .side-foot { display: none; }
  .main { padding: 18px 14px; }
}
</style>
