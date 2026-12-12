<script setup lang="ts">
import type { ItemView } from '#shared/types'

// ลงทะเบียน service worker + ตรวจสถานะ PWA
const { installed } = usePwa()
const { checkExpiring } = useNotify()
const { items, loaded, refresh } = useInventory()

// เมื่อแอปเปิดขึ้นครั้งแรก: โหลดคลัง + เตือนของใกล้หมดอายุ (วันละครั้ง)
onMounted(async () => {
  try {
    if (!loaded.value) await refresh()
    await checkExpiring(items.value as ItemView[])
  } catch {
    /* ออฟไลน์ — ใช้แคชแทน */
  }
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
