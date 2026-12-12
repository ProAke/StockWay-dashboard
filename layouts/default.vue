<script setup lang="ts">
const { connected } = useRealtime()
const { installed, installPrompt, isIOS, online, install } = usePwa()
const { items, pending } = useInventory()
const route = useRoute()

const lan = [
  { to: '/', label: 'พูดกับสมอง', short: 'พูด', icon: '💬' },
  { to: '/inventory', label: 'คลังของ', short: 'คลัง', icon: '📦' },
  { to: '/boxes', label: 'กล่อง', short: 'กล่อง', icon: '🗃️' },
  { to: '/brain', label: 'สมองเพชร', short: 'สมอง', icon: '💎' },
  { to: '/settings', label: 'ตั้งค่า', short: 'ตั้งค่า', icon: '⚙️' },
]

// หน้าแชท: เต็มพื้นที่ ไม่มี padding/sidebar
const isChat = computed(() => route.path === '/')

const bottomNav = computed(() =>
  lan.filter((n) => ['/', '/inventory', '/boxes', '/brain', '/settings'].includes(n.to))
)

const tipDismissed = useState<boolean>('install-tip-dismissed', () => false)
onMounted(() => {
  try {
    if (localStorage.getItem('sw-install-tip-dismissed')) tipDismissed.value = true
  } catch {}
})
function dismissTip() {
  tipDismissed.value = true
  try { localStorage.setItem('sw-install-tip-dismissed', '1') } catch {}
}
</script>

<template>
  <div class="shell" :class="{ 'is-chat': isChat }">
    <div v-if="!online" class="offline-bar">📡 ออฟไลน์ — บันทึกในเครื่องก่อน แล้วซิงก์เองเมื่อมีเน็ต</div>

    <aside v-if="!isChat" class="sidebar">
      <div class="brand">
        <div class="brand-mark">💎</div>
        <div>
          <div class="brand-name">StockWay</div>
          <div class="brand-sub">พูดแล้วจำ</div>
        </div>
      </div>
      <nav class="nav">
        <NuxtLink v-for="n in lan" :key="n.to" :to="n.to" class="nav-item" :class="{ active: route.path === n.to }">
          <span class="nav-icon">{{ n.icon }}</span>
          <span>{{ n.label }}</span>
        </NuxtLink>
      </nav>
      <div class="side-foot">
        <div class="row small">
          <span class="live-dot" :class="{ off: !connected }" />
          <span class="muted">{{ connected ? 'พร้อมรับคำสั่ง' : 'กำลังเชื่อมต่อ…' }}</span>
        </div>
        <div class="row" style="margin-top:10px; gap:8px">
          <NuxtLink to="/install" class="mini-link">📱 ติดตั้ง</NuxtLink>
          <NuxtLink to="/settings" class="mini-link">⚙️ ตั้งค่า</NuxtLink>
        </div>
      </div>
    </aside>

    <main class="main">
      <slot />
    </main>

    <Transition name="slide-up">
      <div v-if="!isChat && !installed && !tipDismissed && (installPrompt?.canInstall || isIOS)" class="install-banner">
        <div class="ib-text">
          <b>ติดตั้งเป็นแอป</b>
          <span class="small muted">เปิดจากหน้าจอโฮมได้เลย</span>
        </div>
        <button v-if="installPrompt?.canInstall" class="btn btn-primary small" @click="install">ติดตั้ง</button>
        <NuxtLink v-else to="/install" class="btn btn-primary small">วิธีติดตั้ง</NuxtLink>
        <button class="ib-close" aria-label="ปิด" @click="dismissTip">✕</button>
      </div>
    </Transition>

    <nav class="bottom-nav">
      <NuxtLink
        v-for="n in bottomNav"
        :key="n.to"
        :to="n.to"
        class="bn-item"
        :class="{ active: route.path === n.to, primary: n.to === '/' }"
      >
        <span v-if="n.to === '/'" class="bn-fab">{{ n.icon }}</span>
        <template v-else>
          <span class="bn-icon">{{ n.icon }}</span>
          <span class="bn-label">{{ n.short }}</span>
        </template>
      </NuxtLink>
    </nav>
  </div>
</template>

<style scoped>
.shell { display: flex; min-height: 100vh; }
.sidebar {
  width: 232px; flex-shrink: 0; background: var(--bg-2);
  border-right: 1px solid var(--border); padding: 20px 14px;
  display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh;
}
.brand { display: flex; align-items: center; gap: 12px; padding: 4px 8px 18px; }
.brand-mark {
  width: 44px; height: 44px; border-radius: 12px; background: var(--panel-2);
  border: 1px solid var(--border-2); display: grid; place-items: center; font-size: 24px;
}
.brand-name { font-size: 19px; font-weight: 800; }
.brand-sub { font-size: 11px; color: var(--cyan); font-weight: 700; letter-spacing: .8px; }
.nav { display: flex; flex-direction: column; gap: 4px; flex: 1; }
.nav-item {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 10px;
  color: var(--text-dim); font-weight: 600; border: 1px solid transparent;
}
.nav-item:hover { background: var(--panel); color: var(--text); text-decoration: none; }
.nav-item.active { background: var(--panel-2); color: var(--text); border-color: var(--border-2); }
.nav-icon { font-size: 17px; }
.mini-link {
  font-size: 11.5px; font-weight: 700; color: var(--text-faint);
  padding: 4px 8px; border-radius: 7px; border: 1px solid var(--border);
}
.mini-link:hover { color: var(--text); border-color: var(--border-2); text-decoration: none; }
.side-foot { border-top: 1px solid var(--border); padding-top: 14px; }
.main { flex: 1; padding: 26px 30px 60px; max-width: 1180px; margin: 0 auto; width: 100%; }

/* ── หน้าแชทเต็มจอ ── */
.shell.is-chat .main {
  max-width: 780px; padding: 14px 16px 0; margin: 0 auto;
}

.offline-bar {
  position: fixed; top: 0; left: 0; right: 0; z-index: 60;
  background: #3b1d0a; border-bottom: 1px solid #7c2d12; color: #fdba74;
  padding: 7px 14px; text-align: center; font-size: 12.5px; font-weight: 600;
}
.install-banner {
  position: fixed; left: 14px; right: 14px; bottom: 84px; z-index: 45;
  background: var(--panel-2); border: 1px solid var(--border-2); border-radius: 14px;
  padding: 12px 14px; display: flex; align-items: center; gap: 10px;
  box-shadow: 0 12px 32px rgba(0,0,0,.5);
}
.ib-text { display: flex; flex-direction: column; line-height: 1.3; flex: 1; }
.ib-close { background: none; border: none; color: var(--text-faint); font-size: 15px; padding: 6px; cursor: pointer; }
.slide-up-enter-active, .slide-up-leave-active { transition: all .25s ease; }
.slide-up-enter-from, .slide-up-leave-to { opacity: 0; transform: translateY(14px); }

.bottom-nav { display: none; }

@media (max-width: 820px) {
  .shell { flex-direction: column; }
  .sidebar { display: none; }
  .main { padding: 14px 14px calc(84px + env(safe-area-inset-bottom)); }
  .shell.is-chat .main { padding: 10px 12px calc(74px + env(safe-area-inset-bottom)); }

  .bottom-nav {
    display: flex; align-items: flex-end; justify-content: space-around;
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 50;
    background: #0d131a; border-top: 1px solid var(--border);
    padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
    box-shadow: 0 -6px 20px rgba(0,0,0,.35);
  }
  .bn-item {
    flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px;
    color: var(--text-faint); font-size: 10.5px; font-weight: 700;
    padding: 6px 2px; border-radius: 10px; min-height: 48px; justify-content: center;
  }
  .bn-item:hover, .bn-item.active { text-decoration: none; color: var(--text); }
  .bn-icon { font-size: 19px; line-height: 1; }
  .bn-label { line-height: 1; }
  .bn-item.primary { flex: 0 0 66px; }
  .bn-fab {
    width: 54px; height: 54px; border-radius: 50%;
    background: var(--cyan); color: #06202a;
    display: grid; place-items: center; font-size: 24px;
    margin-top: -24px; border: 4px solid #0d131a;
    box-shadow: 0 6px 16px rgba(34, 211, 238, .35);
  }
  .bn-item.primary.active .bn-fab { background: #67e8f9; }
  .install-banner { bottom: calc(76px + env(safe-area-inset-bottom)); }
}
</style>
