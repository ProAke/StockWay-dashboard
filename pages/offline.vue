<script setup lang="ts">
useHead({ title: 'ออฟไลน์ — StockWay' })
const { online } = usePwa()
</script>

<template>
  <div class="card off">
    <div style="font-size:48px">📡</div>
    <h1 style="margin:10px 0 4px; font-size:24px">ตอนนี้ออฟไลน์อยู่</h1>
    <p class="muted" style="margin-top:0">
      StockWay ยังเก็บหน้าจอที่เคยเปิดไว้ให้ แต่การบันทึกของใหม่ต้องต่ออินเทอร์เน็ต
    </p>
    <div class="row" style="justify-content:center">
      <NuxtLink to="/" class="btn">ลองอีกครั้ง</NuxtLink>
      <NuxtLink to="/inventory" class="btn btn-primary">ดูคลังที่แคชไว้</NuxtLink>
    </div>
    <p class="small faint" style="margin-top:16px">
      สถานะ: {{ online ? 'ออนไลน์แล้ว ✓' : 'ยังไม่มีการเชื่อมต่อ' }}
    </p>
  </div>
</template>

<style scoped>
.off { text-align: center; padding: 50px 20px; max-width: 560px; margin: 40px auto; }
</style>
