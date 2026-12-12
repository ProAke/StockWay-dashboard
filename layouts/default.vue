<script setup lang="ts">
const { connected } = useRealtime()
const { installed, installPrompt, isIOS, online, install } = usePwa()
const route = useRoute()

const nav = [
  { to: '/', label: 'แดชบอร์ด', short: 'แดชบอร์ด', icon: '📊' },
  { to: '/inventory', label: 'คลังของ', short: 'คลังของ', icon: '📦' },
  { to: '/capture', label: 'ถ่ายรูปเข้าคลัง', short: 'ถ่ายรูป', icon: '📸', primary: true },
  { to: '/brain', label: 'สมองเพชร', short: 'สมอง', icon: '💎' },
  { to: '/install', label: 'ติดตั้งแอป', short: 'ติดตั้ง', icon: '📱' },
  { to: '/settings', label: 'ตั้งค่า', short: 'ตั้งค่า', icon: '⚙️' },
]

// แถบล่างมือถือ: 4 หลัก + FAB กลาง
const bottomNav = computed(() =>
  nav.filter((n) => ['/', '/inventory', '/capture', '/brain', '/settings'].includes(n.to))
)

const showInstallTip = ref(false)
const tipDismissed = useState<boolean>('install-tip-dismissed', () => false)

onMounted(() => {
  try {
    if (localStorage.getItem('sw-install-tip-dismissed')) tipDismissed.value = true
  } catch {
    /* ignore */
  }
})

function dismissTip() {
  tipDismissed.value = true
  try {
    localStorage.setItem('sw-install-tip-dismissed', '1')
  } catch {
    /* ignore */
  }
}

const isCapture = computed(() => route.path === '/capture')
</script>

<template>
  <div class="shell" :class="{ 'on-capture': isCapture }">
    <!-- แถบออฟไลน์ -->
    <div v-if="!online" class="offline-bar">📡 ออฟไลน์ — การบันทึกใหม่จะใช้ได้เมื่อกลับมาออนไลน์</div>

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
        <div class="faint small" style="margin-top:6px">รันได้ทุก OS · มือถือติดตั้งเป็นแอปได้</div>
        <div class="row" style="margin-top:10px; gap:8px">
          <NuxtLink to="/install" class="mini-link">📱 ติดตั้ง</NuxtLink>
          <NuxtLink to="/settings" class="mini-link">⚙️ ตั้งค่า</NuxtLink>
        </div>
      </div>
    </aside>

    <main class="main">
      <slot />
    </main>

    <!-- แบนเนอร์ชวนติดตั้ง (มือถือ) -->
    <Transition name="slide-up">
      <div
        v-if="!installed && !tipDismissed && (installPrompt?.canInstall || isIOS)"
        class="install-banner"
      >
        <div class="ib-text">
          <b>ติดตั้ง StockWay เป็นแอป</b>
          <span class="small muted">เปิดจากหน้าจอโฮมได้เลย</span>
        </div>
        <button v-if="installPrompt?.canInstall" class="btn btn-primary small" @click="install">ติดตั้ง</button>
        <NuxtLink v-else to="/install" class="btn btn-primary small">วิธีติดตั้ง</NuxtLink>
        <button class="ib-close" aria-label="ปิด" @click="dismissTip">✕</button>
      </div>
    </Transition>

    <!-- Bottom nav (มือถือ) — 5 ช่อง: แดชบอร์ด · คลัง · ถ่ายรูป · สมอง · ตั้งค่า -->
    <nav class="bottom-nav">
      <NuxtLink
        v-for="n in bottomNav"
        :key="n.to"
        :to="n.to"
        class="bn-item"
        :class="{ active: route.path === n.to, primary: n.primary }"
      >
        <span v-if="n.primary" class="bn-fab">{{ n.icon }}</span>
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
.mini-link {
  font-size: 11.5px; font-weight: 700; color: var(--text-faint);
  padding: 4px 8px; border-radius: 7px; border: 1px solid var(--border);
}
.mini-link:hover { color: var(--text); border-color: var(--border-2); text-decoration: none; }
.side-foot { border-top: 1px solid var(--border); padding-top: 14px; }
.main { flex: 1; padding: 26px 30px 60px; max-width: 1280px; margin: 0 auto; width: 100%; }

.offline-bar {
  position: fixed; top: 0; left: 0; right: 0; z-index: 60;
  background: #3b1d0a; border-bottom: 1px solid #7c2d12; color: #fdba74;
  padding: 7px 14px; text-align: center; font-size: 12.5px; font-weight: 600;
}

.install-banner {
  position: fixed; left: 14px; right: 14px; bottom: 84px; z-index: 45;
  background: var(--panel-2); border: 1px solid var(--border-2);
  border-radius: 14px; padding: 12px 14px;
  display: flex; align-items: center; gap: 10px;
  box-shadow: 0 12px 32px rgba(0,0,0,.5);
}
.ib-text { display: flex; flex-direction: column; line-height: 1.3; flex: 1; }
.ib-close {
  background: none; border: none; color: var(--text-faint);
  font-size: 15px; padding: 6px; cursor: pointer;
}
.slide-up-enter-active, .slide-up-leave-active { transition: all .25s ease; }
.slide-up-enter-from, .slide-up-leave-to { opacity: 0; transform: translateY(14px); }

/* ── Bottom nav ── */
.bottom-nav { display: none; }

@media (max-width: 820px) {
  .shell { flex-direction: column; }
  .sidebar { display: none; }
  .main { padding: 16px 14px calc(96px + env(safe-area-inset-bottom)); }
  /* หน้าแคปเจอร์: ไม่ต้องเหลือที่ให้ bottom nav มาก */
  .on-capture .main { padding-bottom: calc(96px + env(safe-area-inset-bottom)); }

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
  .bn-item.active:not(.primary) .bn-icon { transform: translateY(-1px); }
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
