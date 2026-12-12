<script setup lang="ts">
// หน้านี้ถูกแทนที่ด้วยหน้าแชท — เก็บไว้เพื่อ redirect (ลิงก์เก่า/บุ๊กมาร์ก)
useHead({ title: 'ถ่ายรูปเข้าคลัง — StockWay' })
await navigateTo('/?camera=1', { replace: true })
</script>

<template>
  <div class="card" style="text-align:center; padding:44px">
    <div style="font-size:34px">📸</div>
    <p class="muted">กำลังพาไปหน้า “พูดกับสมอง”…</p>
    <NuxtLink to="/" class="btn btn-primary">ไปเลย</NuxtLink>
  </div>
</template>
