<script setup>
import { ref, computed, onUnmounted } from 'vue'
import GrandmasterStar from './GrandmasterStar.vue'

const props = defineProps({
  onComplete: { type: Function, default: null },
})

const BOAT_TOP_MIN = 18
const BOAT_TOP_MAX = 72
const boatTopPercent = ref(BOAT_TOP_MAX)
const completed = ref(false)
const boatRef = ref(null)
const dragStartY = ref(null)
const dragStartBoat = ref(null)

const progressPercent = computed(() => {
  const range = BOAT_TOP_MAX - BOAT_TOP_MIN
  const current = BOAT_TOP_MAX - boatTopPercent.value
  return Math.min(100, Math.max(0, (current / range) * 100))
})

function playRowSound() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(261.63, now)
    osc.frequency.exponentialRampToValueAtTime(196, now + 0.12)
    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
    osc.start(now)
    osc.stop(now + 0.22)
  } catch (_) {}
}

function finishCrossing() {
  if (completed.value) return
  completed.value = true
  playRowSound()
  setTimeout(() => props.onComplete?.(), 900)
}

function onTap() {
  if (completed.value) return
  playRowSound()
  const next = Math.max(BOAT_TOP_MIN, boatTopPercent.value - 10)
  boatTopPercent.value = next
  if (next <= BOAT_TOP_MIN) finishCrossing()
}

function onPointerDown(e) {
  if (completed.value) return
  const y = e.touches ? e.touches[0].clientY : e.clientY
  dragStartY.value = y
  dragStartBoat.value = boatTopPercent.value
  if (e.touches) {
    window.addEventListener('touchmove', onPointerMove, { passive: false })
    window.addEventListener('touchend', onPointerUp)
  } else {
    window.addEventListener('mousemove', onPointerMove)
    window.addEventListener('mouseup', onPointerUp)
  }
}

function onPointerMove(e) {
  if (dragStartY.value == null) return
  e.preventDefault?.()
  const y = e.touches ? e.touches[0].clientY : e.clientY
  const deltaY = dragStartY.value - y
  const movePercent = deltaY * 0.2
  let next = dragStartBoat.value - movePercent
  next = Math.max(BOAT_TOP_MIN, Math.min(BOAT_TOP_MAX, next))
  boatTopPercent.value = next
  if (next <= BOAT_TOP_MIN) finishCrossing()
}

function onPointerUp() {
  dragStartY.value = null
  dragStartBoat.value = null
  window.removeEventListener('touchmove', onPointerMove)
  window.removeEventListener('touchend', onPointerUp)
  window.removeEventListener('mousemove', onPointerMove)
  window.removeEventListener('mouseup', onPointerUp)
}

function onRow(e) {
  if (completed.value) return
  if (dragStartY.value != null) return
  onTap()
}

onUnmounted(() => {
  window.removeEventListener('touchmove', onPointerMove)
  window.removeEventListener('touchend', onPointerUp)
  window.removeEventListener('mousemove', onPointerMove)
  window.removeEventListener('mouseup', onPointerUp)
})

defineExpose({
  getAnchorRect() {
    const el = boatRef.value
    return el?.getBoundingClientRect?.() ?? null
  },
})
</script>

<template>
  <div
    class="relative h-full w-full overflow-hidden"
    style="background: linear-gradient(180deg, #0f172a 0%, #1e1b4b 35%, #312e81 65%, #1e3a5f 100%);"
  >
    <!-- 水面光效 + 细线波纹 -->
    <div
      class="pointer-events-none absolute inset-0"
      aria-hidden="true"
      style="
        background:
          linear-gradient(180deg, transparent 0%, rgba(52, 211, 153, 0.06) 40%, rgba(167, 139, 250, 0.08) 100%);
      "
    />
    <div
      class="pointer-events-none absolute inset-0 opacity-20"
      aria-hidden="true"
      style="
        background: repeating-linear-gradient(
          180deg,
          transparent 0px,
          transparent 48px,
          rgba(52, 211, 153, 0.15) 48px,
          rgba(52, 211, 153, 0.15) 49px
        );
      "
    />
    <!-- 彼岸：顶部微光 -->
    <div
      class="pointer-events-none absolute left-0 right-0 top-0 h-32"
      style="background: linear-gradient(180deg, rgba(251, 191, 36, 0.12) 0%, transparent 100%);"
      aria-hidden="true"
    />

    <!-- 标题 + 进度条 -->
    <div class="absolute left-0 right-0 top-0 z-10 px-6 pt-8">
      <p class="text-center font-mono text-xs uppercase tracking-[0.2em] text-zen-green/90">
        功德圆满 · 渡往祝福星空
      </p>
      <p class="mt-2 text-center font-mono text-sm text-white/70">
        划动屏幕驱动光舟，抵达马年祝福星空
      </p>
      <div class="mt-4 flex items-center justify-center gap-3">
        <div class="h-2 w-32 overflow-hidden rounded-full bg-slate-800/80">
          <div
            class="h-full rounded-full bg-gradient-to-r from-zen-green/60 to-zen-green transition-all duration-200 ease-out"
            :style="{ width: `${progressPercent}%` }"
          />
        </div>
        <span class="font-mono text-sm tabular-nums text-zen-green">{{ Math.round(progressPercent) }}%</span>
      </div>
    </div>

    <!-- 划动区域：点击或上滑拖拽驱动木舟 -->
    <div
      class="absolute inset-0 z-[5] cursor-pointer select-none touch-manipulation outline-none"
      aria-label="划动"
      @click="onRow"
      @touchstart.passive="onPointerDown"
      @mousedown="onPointerDown"
    >
      <!-- 木舟：真实船形 SVG，随进度平滑上移 -->
      <div
        ref="boatRef"
        class="boat-wrap absolute left-1/2 w-36 -translate-x-1/2"
        :style="{ top: `${boatTopPercent}%`, transition: dragStartY === null ? 'top 0.35s cubic-bezier(0.25, 0.46, 0.45, 0.94)' : 'none' }"
      >
        <div class="boat-glow relative flex flex-col items-center justify-end pb-1">
          <!-- 宗师版光舟：背后旋转环 + 船体渐变 + 船头灯呼吸 -->
          <svg
            class="boat-svg block text-zen-green"
            viewBox="0 0 100 100"
            width="136"
            height="136"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            style="filter: drop-shadow(0 0 12px currentColor);"
          >
            <defs>
              <linearGradient id="crossing-boat-hull" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style="stop-color: currentColor; stop-opacity: 0.12" />
                <stop offset="100%" style="stop-color: currentColor; stop-opacity: 0.03" />
              </linearGradient>
              <linearGradient id="crossing-boat-lamp" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color: #fcd34d; stop-opacity: 1" />
                <stop offset="100%" style="stop-color: #34d399; stop-opacity: 0.9" />
              </linearGradient>
            </defs>
            <g opacity="0.35" stroke-width="1">
              <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="25s" repeatCount="indefinite" />
              <circle cx="50" cy="50" r="42" stroke-dasharray="4 6" />
              <circle cx="50" cy="50" r="46" stroke-dasharray="8 8" opacity="0.6" />
            </g>
            <path d="M12 48 L 28 72 L 72 72 L 88 48" fill="url(#crossing-boat-hull)" stroke-width="2" />
            <path d="M22 78 L 78 78" stroke-opacity="0.3" stroke-dasharray="4 4" stroke-width="1" />
            <path d="M32 84 L 68 84" stroke-opacity="0.15" stroke-dasharray="2 3" stroke-width="1" />
            <path d="M50 68 V 18" stroke-width="2.5" />
            <path d="M50 18 L 82 48 L 50 58" fill="currentColor" fill-opacity="0.08" stroke-width="1" />
            <circle cx="88" cy="48" r="4" fill="url(#crossing-boat-lamp)" stroke="none">
              <animate attributeName="opacity" values="0.7;1;0.7" dur="2s" repeatCount="indefinite" />
            </circle>
            <circle cx="88" cy="48" r="1.5" fill="#fff" stroke="none" opacity="0.9" />
          </svg>
          <span class="boat-label mt-1 font-mono text-[11px] font-medium tracking-[0.28em] text-zen-green/90">光舟</span>
        </div>
      </div>
    </div>

    <!-- 抵达提示：卡片式 -->
    <Transition
      enter-active-class="transition duration-500 ease-out"
      enter-from-class="opacity-0 scale-90"
      enter-to-class="opacity-100 scale-100"
    >
      <div
        v-if="completed"
        class="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6"
      >
        <div class="arrive-card rounded-2xl border-2 border-zen-gold/60 bg-amber-950/80 px-8 py-6 text-center shadow-[0_0_40px_rgba(251,191,36,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]">
          <GrandmasterStar :size="48" variant="gold" :breathe="true" />
          <p class="mt-2 font-serif text-xl font-bold tracking-wide text-zen-gold">抵达祝福星空</p>
          <p class="mt-1 font-mono text-xs text-amber-300/80">马年星图 · 即将揭晓你的祝福</p>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.boat-wrap {
  margin-top: -2rem;
}
.boat-glow {
  padding: 0.6rem 0.75rem;
  border-radius: 1.25rem;
  background:
    linear-gradient(180deg, rgba(52, 211, 153, 0.08) 0%, rgba(52, 211, 153, 0.02) 45%, transparent 100%);
  box-shadow:
    0 0 20px rgba(52, 211, 153, 0.25),
    0 0 40px rgba(52, 211, 153, 0.15),
    0 0 60px rgba(52, 211, 153, 0.08),
    inset 0 1px 0 rgba(52, 211, 153, 0.2),
    inset 0 -1px 0 rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(52, 211, 153, 0.5);
  animation: boat-float 2.8s ease-in-out infinite;
}
.boat-label {
  text-shadow: 0 0 12px rgba(52, 211, 153, 0.6), 0 0 24px rgba(52, 211, 153, 0.3);
}
@keyframes boat-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}
.arrive-card {
  animation: arrive-pulse 1.5s ease-in-out infinite;
}
@keyframes arrive-pulse {
  0%, 100% { box-shadow: 0 0 40px rgba(251, 191, 36, 0.2), inset 0 1px 0 rgba(255,255,255,0.1); }
  50% { box-shadow: 0 0 56px rgba(251, 191, 36, 0.35), inset 0 1px 0 rgba(255,255,255,0.15); }
}
</style>
