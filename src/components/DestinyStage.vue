<script setup>
import { ref } from 'vue'
import DestinySection from './DestinySection.vue'

const sectionRef = ref(null)

defineExpose({
  getAnchorRect() {
    return sectionRef.value?.getAnchorRect?.() ?? null
  },
})
</script>

<template>
  <div class="absolute inset-0 h-[100dvh] w-full">
    <DestinySection ref="sectionRef" />
  </div>
</template>
