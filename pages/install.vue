<script setup lang="ts">
import qrcode from 'qrcode-generator'

useHead({
  title: 'ติดตั้ง StockWay บนมือถือ',
  meta: [{ name: 'description', content: 'สแกน QR เพื่อเปิด StockWay บนมือถือและติดตั้งเป็นแอป' }],
})

const { installPrompt, installed, isIOS, isAndroid, install } = usePwa()
const config = useRuntimeConfig()

// ใช้ URL จริงของ request (SSR) — override ได้ด้วย NUXT_PUBLIC_PUBLIC_APP_URL
const requestUrl = useRequestURL()
const appUrl = computed(() => config.public.publicAppUrl || requestUrl.origin)

const qrSvg = computed(() => {
  try {
    const qr = qrcode(0, 'M')
    qr.addData(appUrl.value || 'http://localhost:3000')
    qr.make()
    return qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true })
  } catch {
    return ''
  }
})

const copied = ref(false)
async function copyLink() {
  try {
    await navigator.clipboard.writeText(appUrl.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div class="wrap">
    <header style="text-align:center; margin-bottom:22px">
      <div style="font-size:46px">📱</div>
      <h1 style="font-size:26px; font-weight:800; margin:8px 0 4px">ติดตั้ง StockWay บนมือถือ</h1>
      <p class="muted" style="margin:0">ใช้ได้เลยแบบแอปจริง — ไอคอนบนหน้าจอโฮม · กล้อง · เต็มจอ · เปิดเร็ว</p>
    </header>

    <div class="grid grid-2" style="align-items:start">
      <!-- QR -->
      <section class="card" style="text-align:center">
        <h2 class="sec">1. สแกน QR ด้วยมือถือ</h2>
        <div class="qr" v-html="qrSvg" />
        <div class="url-box">
          <code class="url">{{ appUrl }}</code>
          <button class="btn small" @click="copyLink">{{ copied ? 'คัดลอกแล้ว ✓' : 'คัดลอก' }}</button>
        </div>
        <p class="small faint" style="margin:10px 0 0">
          เปิดด้วย Chrome บน Android (vivo Y20 แนะนำ Chrome) · iPhone ใช้ Safari
        </p>
      </section>

      <!-- Steps -->
      <section class="card">
        <h2 class="sec">2. ติดตั้งเป็นแอป</h2>

        <div v-if="installed" class="banner ok">
          ✅ ติดตั้งแล้ว — เปิดใช้งานจากไอคอน StockWay บนหน้าจอโฮมได้เลย
        </div>

        <template v-else>
          <div v-if="installPrompt?.canInstall" class="banner info">
            เบราว์เซอร์นี้ติดตั้งได้ด้วยปุ่มเดียว
          </div>
          <button v-if="installPrompt?.canInstall" class="btn btn-primary wide" @click="install">
            ⬇ ติดตั้ง StockWay
          </button>

          <div v-if="isAndroid && !installPrompt?.canInstall" class="steps">
            <div class="step"><span class="num">1</span> เปิดเว็บนี้ใน <b>Chrome</b></div>
            <div class="step"><span class="num">2</span> แตะเมนู ⋮ มุมขวาบน</div>
            <div class="step"><span class="num">3</span> เลือก <b>“ติดตั้งแอป”</b> หรือ <b>“เพิ่มไปที่หน้าจอหลัก”</b></div>
            <div class="step"><span class="num">4</span> เปิดจากไอคอน StockWay บนหน้าจอโฮม</div>
          </div>

          <div v-else-if="isIOS" class="steps">
            <div class="step"><span class="num">1</span> เปิดเว็บนี้ใน <b>Safari</b></div>
            <div class="step"><span class="num">2</span> แตะปุ่ม <b>แชร์</b> (สี่เหลี่ยมลูกศรขึ้น)</div>
            <div class="step"><span class="num">3</span> เลือก <b>“เพิ่มไปยังหน้าจอโฮม”</b></div>
          </div>

          <div v-else class="steps">
            <div class="step"><span class="num">1</span> ใช้มือถือสแกน QR ด้านซ้าย</div>
            <div class="step"><span class="num">2</span> เปิดด้วย Chrome (Android) หรือ Safari (iPhone)</div>
            <div class="step"><span class="num">3</span> เมนูเบราว์เซอร์ → <b>ติดตั้งแอป / เพิ่มไปที่หน้าจอหลัก</b></div>
          </div>
        </template>

        <div class="divider" />

        <h3 class="sec-sm">💡 เคล็ดลับบน vivo Y20</h3>
        <ul class="tips">
          <li>ให้สิทธิ์ <b>กล้อง</b> กับ Chrome ครั้งแรกที่กดเปิดกล้อง</li>
          <li>ติดตั้งแล้วปุ่ม “ถ่ายรูปเข้าคลัง” อยู่แถบล่างจอ — แตะได้เลย</li>
          <li>กล้องใช้ได้เมื่อเปิดผ่าน <b>https</b> หรือ <b>localhost</b> เท่านั้น</li>
          <li>เพิ่ม StockWay เป็นแอปแล้วเปิดได้เต็มจอ ไม่มีแถบที่อยู่เว็บ</li>
        </ul>
      </section>
    </div>

    <div style="text-align:center; margin-top:18px">
      <NuxtLink to="/capture" class="btn btn-primary">📸 ลองถ่ายรูปเข้าคลังเลย</NuxtLink>
    </div>
  </div>
</template>

<style scoped>
.wrap { max-width: 940px; margin: 0 auto; }
.sec { font-size: 16px; font-weight: 700; margin: 0 0 14px; }
.sec-sm { font-size: 14px; font-weight: 700; margin: 0 0 8px; }
.qr {
  background: #fff; border-radius: 14px; padding: 12px;
  width: min(260px, 70vw); margin: 0 auto;
}
.qr :deep(svg) { width: 100%; height: auto; display: block; }
.url-box {
  display: flex; align-items: center; gap: 8px; justify-content: center;
  margin-top: 12px; flex-wrap: wrap;
}
.url {
  font-size: 12px; padding: 6px 10px; border-radius: 8px;
  background: var(--bg-2); border: 1px solid var(--border-2);
  word-break: break-all; max-width: 100%;
}
.banner { padding: 12px 14px; border-radius: 10px; font-weight: 600; margin-bottom: 12px; }
.banner.ok { background: #0d2b21; border: 1px solid #14532d; color: var(--emerald); }
.banner.info { background: #0c2a33; border: 1px solid #155e75; color: var(--cyan); }
.wide { width: 100%; justify-content: center; margin-bottom: 14px; }
.steps { display: flex; flex-direction: column; gap: 10px; }
.step { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; }
.num {
  width: 22px; height: 22px; border-radius: 50%; flex-shrink: 0;
  background: var(--panel-2); border: 1px solid var(--border-2);
  display: grid; place-items: center; font-size: 12px; font-weight: 700;
}
.divider { height: 1px; background: var(--border); margin: 18px 0; }
.tips { margin: 0; padding-left: 18px; font-size: 13px; color: var(--text-dim); }
.tips li { margin-bottom: 6px; }
</style>
