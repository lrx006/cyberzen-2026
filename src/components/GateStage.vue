<script setup>
import { ref } from 'vue'
import GateSection from './GateSection.vue'

const props = defineProps({
  onComplete: { type: Function, default: null },
})

const sectionRef = ref(null)

function handleComplete() {
  props.onComplete?.()
}

defineExpose({
  getAnchorRect() {
    return sectionRef.value?.getAnchorRect?.() ?? null
  },
})
</script>

<template>
  <div class="absolute inset-0 h-[100dvh] w-full">
    <GateSection ref="sectionRef" @complete="handleComplete" />
  </div>
</template>
