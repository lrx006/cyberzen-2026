<script setup>
import { onMounted, ref } from 'vue'

const emit = defineEmits(['done'])
const visible = ref(true)
const countdown = ref(3)

onMounted(() => {
  const forceEnter = () => {
    visible.value = false
    emit('done')
  }
  setTimeout(forceEnter, 3000)

  const tick = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) clearInterval(tick)
  }, 1000)
})
</script>

<template>
  <Transition
    enter-active-class="transition-opacity duration-200 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition-all duration-500 ease-in-out"
    leave-from-class="opacity-100 scale-100"
    leave-to-class="opacity-0 scale-95"
  >
    <div
      v-if="visible"
      class="fixed inset-0 z-[100] flex items-center justify-center bg-[#0a0a0f]/98 backdrop-blur-md"
      aria-hidden="true"
    >
      <div class="flex flex-col items-center gap-6">
        <div
          class="h-14 w-14 rounded-full border-2 border-zen-green/90 border-t-transparent"
          style="box-shadow: 0 0 28px rgba(52, 211, 153, 0.25); animation: spin-slow 0.9s linear infinite;"
          role="status"
          aria-label="正在连接马年星图"
        />
        <p class="text-center font-mono text-base tracking-[0.2em] text-zen-green/95">
          <span class="animate-pulse">正在连接马年星图</span>
          <span class="inline-block w-2 animate-pulse" style="animation-duration: 0.6s;">…</span>
        </p>
        <p class="font-mono text-xs text-white/50">
          {{ countdown }} 秒后自动进入
        </p>
      </div>
    </div>
  </Transition>
</template>
