<script setup>
import { ref, onMounted } from 'vue'
import confetti from 'canvas-confetti'
import GrandmasterStar from './GrandmasterStar.vue'

const props = defineProps({
  from: { type: String, default: '' },
  to: { type: String, default: '' },
  msg: { type: String, default: '' },
})

const revealed = ref(false)

function playRevealChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const now = ctx.currentTime
    const notes = [523.25, 392, 329.63, 261.63]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + i * 0.07)
      gain.gain.setValueAtTime(0, now + i * 0.07)
      gain.gain.linearRampToValueAtTime(0.12, now + i * 0.07 + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.4)
      osc.start(now + i * 0.07)
      osc.stop(now + i * 0.07 + 0.42)
    })
  } catch (_) {}
}

function fireRevealConfetti() {
  confetti({ particleCount: 80, spread: 100, origin: { y: 0.5 }, colors: ['#a78bfa', '#fbbf24', '#34d399', '#fff'] })
  setTimeout(() => {
    confetti({ particleCount: 40, spread: 60, origin: { x: 0.3, y: 0.6 }, colors: ['#fbbf24', '#34d399'] })
    confetti({ particleCount: 40, spread: 60, origin: { x: 0.7, y: 0.6 }, colors: ['#a78bfa', '#fbbf24'] })
  }, 200)
}

function openBlessing() {
  if (revealed.value) return
  revealed.value = true
  playRevealChime()
  fireRevealConfetti()
}

onMounted(() => {
  document.body.style.overflow = 'hidden'
})
</script>

<template>
  <div
    class="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-6 py-12"
    style="background: linear-gradient(180deg, #0f172a 0%, #1e1b4b 40%, #312e81 70%, #0a0a0f 100%);"
  >
    <!-- 背景光晕 -->
    <div
      class="pointer-events-none absolute inset-0"
      aria-hidden="true"
      style="
        background:
          radial-gradient(ellipse 80% 50% at 50% 20%, rgba(167, 139, 250, 0.15) 0%, transparent 50%),
          radial-gradient(ellipse 100% 80% at 50% 80%, rgba(251, 191, 36, 0.1) 0%, transparent 55%);
      "
    />

    <!-- 未拆开：悬念 -->
    <Transition
      enter-active-class="transition duration-500 ease-out"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition duration-400 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0 scale-105"
    >
      <div
        v-if="!revealed"
        class="relative z-10 flex flex-col items-center gap-8 text-center"
      >
        <p class="font-mono text-sm uppercase tracking-[0.3em] text-zen-purple-soft/70">
          你有一份新年祝福
        </p>
        <p class="text-center font-mono text-xs text-white/50">
          有人为你点亮了祝福星空，并留下了这句话
        </p>
        <div
          class="envelope flex h-36 w-44 flex-col items-center justify-center rounded-2xl border-2 border-zen-gold/70 bg-gradient-to-b from-amber-950/60 to-amber-950/40 shadow-[0_0_48px_rgba(251,191,36,0.25),inset_0_1px_0_rgba(255,255,255,0.12)]"
          style="animation: envelope-glow 2.5s ease-in-out infinite;"
        >
          <GrandmasterStar :size="56" variant="gold" :breathe="true" />
          <span class="mt-3 font-mono text-xs tracking-wider text-amber-300/90">马年星图 · 祝福已封存</span>
        </div>
        <button
          type="button"
          class="rounded-xl border-2 border-zen-gold/80 bg-zen-gold/25 px-10 py-3.5 font-mono text-sm font-medium tracking-wider text-zen-gold shadow-[0_0_28px_rgba(251,191,36,0.3)] transition hover:bg-zen-gold/35 hover:shadow-[0_0_40px_rgba(251,191,36,0.4)] active:scale-[0.94] active:brightness-110"
          @click="openBlessing"
        >
          点击拆开
        </button>
      </div>
    </Transition>

    <!-- 已拆开：揭晓 -->
    <Transition
      enter-active-class="transition duration-600 ease-out"
      enter-from-class="opacity-0 scale-90"
      enter-to-class="opacity-100 scale-100"
    >
      <div
        v-if="revealed"
        class="relative z-10 flex max-w-sm flex-col items-center gap-6 text-center"
      >
        <p class="font-mono text-xs uppercase tracking-[0.2em] text-zen-purple-soft/80">
          送给你的祝福
        </p>
        <h1 class="font-serif text-2xl font-bold text-zen-gold md:text-3xl" style="text-shadow: 0 0 20px rgba(251,191,36,0.4);">
          {{ from || '一位朋友' }}
        </h1>
        <div class="w-full rounded-xl border-2 border-zen-gold/50 bg-amber-950/50 px-5 py-4 shadow-[inset_0_1px_0_rgba(251,191,36,0.15)]">
          <p v-if="to" class="mb-2 font-mono text-xs text-amber-400/90">送给 {{ to }}</p>
          <p class="font-mono text-base leading-relaxed text-amber-100">
            「{{ msg || '祝你马年大吉，心想事成，平安喜乐！' }}」
          </p>
        </div>
        <p class="font-mono text-xs tracking-wider text-white/50">
          — 马年星图 · 祝福已送达 —
        </p>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
@keyframes envelope-glow {
  0%, 100% { box-shadow: 0 0 40px rgba(251, 191, 36, 0.2), inset 0 1px 0 rgba(255,255,255,0.1); }
  50% { box-shadow: 0 0 56px rgba(251, 191, 36, 0.35), inset 0 1px 0 rgba(255,255,255,0.15); }
}
</style>
