<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import gsap from 'gsap'
import confetti from 'canvas-confetti'
import { useGameStore, useGameStoreActions } from '../composables/useGameStore'

const emit = defineEmits(['complete'])

const store = useGameStore()
const { addMerit, setMeritCount } = useGameStoreActions()
const fishRef = ref(null)

// ─── Phase & speed ─────────────────────────────────────────────────────────
const clickCount = ref(0)

const MERIT_TARGET = 2026  // 通关目标不变

const phase = computed(() => {
  const c = clickCount.value
  if (c < 8) return 1    // 前 8 下 1x，多看点祝福语
  if (c < 33) return 2   // 心流 80x，约 25 下
  return 3                // 量子脚本 50x / AUTO
})

// 功德数字变化时轻微脉冲
const meritPop = ref(false)
let meritPopTimer = null
watch(
  () => store.meritCount,
  () => {
    meritPop.value = true
    if (meritPopTimer) clearTimeout(meritPopTimer)
    meritPopTimer = setTimeout(() => { meritPop.value = false }, 220)
  }
)

const meritPerClick = computed(() => {
  if (phase.value === 1) return 1
  if (phase.value === 2) return 80
  return 50 // also used for auto
})

const speedLabel = computed(() => {
  if (phase.value === 1) return '慢速'
  if (phase.value === 2) return '心流'
  return '自动'
})

// ─── Completion (merit >= MERIT_TARGET) ─────────────────────────────────────
const completed = ref(false)
const whiteout = ref(false)
let completeTimeoutId = null

// 阶段突破庆祝（进入心流/量子脚本时轻量礼花）
const phaseUnlockCelebration = ref(false)
watch(phase, (p, prev) => {
  if (p === 2 && prev === 1) {
    phaseUnlockCelebration.value = true
    confetti({ particleCount: 28, spread: 70, origin: { y: 0.6 }, colors: ['#fbbf24', '#fcd34d', '#34d399'] })
  }
  if (p === 3 && prev === 2) {
    phaseUnlockCelebration.value = true
    confetti({ particleCount: 35, spread: 100, origin: { y: 0.5 }, colors: ['#a78bfa', '#c4b5fd', '#34d399', '#fbbf24'] })
  }
})
watch(phaseUnlockCelebration, (v) => {
  if (v) setTimeout(() => { phaseUnlockCelebration.value = false }, 600)
})

watch(
  () => store.meritCount,
  (n) => {
    if (completed.value) return
    if (n >= MERIT_TARGET) {
      completed.value = true
      whiteout.value = true
      completeTimeoutId = setTimeout(() => {
        emit('complete')
      }, 1500)
    }
  },
  { immediate: true }
)

// ─── Woodblock SFX (Web Audio – no file; optional: replace with Howler + asset) ─────────────────
let audioCtx = null

function ensureAudioCtx() {
  if (audioCtx) return audioCtx
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (Ctx) audioCtx = new Ctx()
  return audioCtx
}

function playWoodblock() {
  const ctx = ensureAudioCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const pitch = 0.88 + (store.meritCount / MERIT_TARGET) * 0.3
  // 主音：清脆「咚」一声，反馈足
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.type = 'sine'
  osc.frequency.setValueAtTime(220 * pitch, now)
  osc.frequency.exponentialRampToValueAtTime(100, now + 0.12)
  gain.gain.setValueAtTime(0.38, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
  osc.start(now)
  osc.stop(now + 0.2)
  const osc2 = ctx.createOscillator()
  const gain2 = ctx.createGain()
  osc2.connect(gain2)
  gain2.connect(ctx.destination)
  osc2.type = 'sine'
  osc2.frequency.setValueAtTime(140 * pitch, now)
  osc2.frequency.exponentialRampToValueAtTime(70, now + 0.08)
  gain2.gain.setValueAtTime(0.14, now)
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
  osc2.start(now)
  osc2.stop(now + 0.14)
}

// ─── Click handler (manual) ────────────────────────────────────────────────
const fishPressed = ref(false)

// 几十种新年祝福语 + 赛博梗，点击时随机浮现，明显且变化多
const FLOAT_BLESSINGS = [
  '新年快乐', '万事如意', '心想事成', '大吉大利', '福星高照', '财源广进',
  '一马当先', '阖家幸福', '岁岁平安', '年年有余', '吉祥如意', '步步高升',
  '前程似锦', '好运连连', '喜气洋洋', '五福临门', '六六大顺', '八方来财',
  '功德+1', '功德圆满', 'Bug-1', 'Tap!', 'Nice!', '叮', '敲一下',
  '心流暴击', 'Combo!', 'Salary++', 'PR 秒过', 'Deploy 成功', 'Merge 顺利',
  '404 好运', 'Cache Hit', 'Latency 0ms', 'Type-Safe 幸福', '年终奖++',
  '发量惊人', '摸鱼合法', '需求少一点', '生产稳如狗', '桃花运溢出',
  '马年大吉', '马到成功', '马年行大运', '2026 顺顺顺', '新年发大财',
  '平安喜乐', '健康长寿', '笑口常开', '福如东海', '寿比南山',
  '代码无 Bug', '编译一次过', '加薪又升职', '脱单在望', '一夜暴富',
]

function pickFloatText() {
  return FLOAT_BLESSINGS[Math.floor(Math.random() * FLOAT_BLESSINGS.length)]
}

// ─── Floating Texts (GSAP 驱动，不经过 Vue 响应式高频更新，防卡顿) ─────
const floatTexts = ref([])
const FLOAT_MAX = 20  // 多留几条，祝福语更丰富

function spawnFloatText(x, y, text) {
  const id = Date.now() + Math.random()
  const vw = typeof window !== 'undefined' ? window.innerWidth : 300
  const vh = typeof window !== 'undefined' ? window.innerHeight : 400
  const clampedX = Math.max(0, Math.min(vw, Number(x) || vw / 2))
  const clampedY = Math.max(0, Math.min(vh, Number(y) || vh / 2))
  if (floatTexts.value.length >= FLOAT_MAX) {
    floatTexts.value = floatTexts.value.slice(1)
  }
  const textObj = { id, x: clampedX, y: clampedY, text: String(text || '') }
  floatTexts.value = [...floatTexts.value, textObj]

  nextTick(() => {
    const el = document.getElementById(`float-${id}`)
    if (el) {
      gsap.fromTo(
        el,
        { y: 0, opacity: 1, scale: 0.9, xPercent: -50 },
        {
          y: -120,
          opacity: 0,
          scale: 1.15,
          xPercent: -50,
          duration: 1.4,
          ease: 'power1.out',
          onComplete: () => {
            floatTexts.value = floatTexts.value.filter((t) => t.id !== id)
          },
        }
      )
    }
  })
}

function getEventPosition(e) {
  if (e?.changedTouches?.[0]) {
    return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY }
  }
  if (e?.touches?.[0]) {
    return { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }
  return { x: e?.clientX ?? window.innerWidth / 2, y: e?.clientY ?? window.innerHeight / 2 }
}

function onFishClick(e) {
  if (completed.value) return
  const pos = e ? getEventPosition(e) : { x: window.innerWidth / 2, y: window.innerHeight / 2 }
  const isManual = e?.isTrusted === true
  if (phase.value < 3) {
    addMerit(meritPerClick.value)
    clickCount.value += 1
    if (isManual) playWoodblock()
    spawnFloatText(pos.x, pos.y, pickFloatText())
  } else {
    addMerit(50)
    if (isManual) playWoodblock()
    spawnFloatText(pos.x, pos.y, pickFloatText())
  }
}

function onFishDown() {
  if (completed.value) return
  fishPressed.value = true
}

function onFishUp() {
  fishPressed.value = false
}

// ─── Auto-clicker (Phase 3)：每秒 +50 ────────────────────────────────────────
const AUTO_INTERVAL_MS = 1000
let autoIntervalId = null

watch(
  phase,
  (p) => {
    if (autoIntervalId) {
      clearInterval(autoIntervalId)
      autoIntervalId = null
    }
    if (p === 3 && !completed.value) {
      autoIntervalId = setInterval(() => {
        if (completed.value) return
        addMerit(50)
        spawnFloatText(window.innerWidth / 2, window.innerHeight / 2, pickFloatText())
      }, AUTO_INTERVAL_MS)
    }
  },
  { immediate: true }
)

// ─── Particle canvas (warp from center) ────────────────────────────────────
const particleCanvasRef = ref(null)
let particleRafId = null
const particles = ref([])
const PARTICLE_COUNT = 56  // 适量粒子，避免低端机卡顿
const PARTICLE_BASE_SPEED = 0.5

function initParticles() {
  const out = []
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const angle = (i / PARTICLE_COUNT) * Math.PI * 2 + Math.random() * 0.5
    const dist = Math.random() * 50
    const speed = PARTICLE_BASE_SPEED + Math.random() * 1.5
    out.push({
      angle: Number.isFinite(angle) ? angle : 0,
      dist: Number.isFinite(dist) ? dist : 0,
      speed: Number.isFinite(speed) ? speed : 1,
    })
  }
  particles.value = out
}

let _cachedMerit = 0
let _cachedPhase = 1
function drawParticles() {
  const canvas = particleCanvasRef.value
  if (!canvas) return

  const w = Math.max(1, window.innerWidth)
  const h = Math.max(1, window.innerHeight)
  const cx = w / 2
  const cy = h / 2
  const maxD = Math.max(w, h) * 0.8
  if (maxD <= 0) { particleRafId = requestAnimationFrame(drawParticles); return }

  _cachedMerit = Number(store.meritCount) || 0
  _cachedPhase = phase.value
  const speedMult = Math.max(0.1, 1 + Math.min(_cachedMerit / MERIT_TARGET, 8))

  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'rgba(0, 0, 0, 0.06)'
  ctx.fillRect(0, 0, w, h)

  const pList = particles.value
  for (let i = 0; i < pList.length; i++) {
    const p = pList[i]
    const speed = Number(p.speed) || 1
    const angle = Number(p.angle) || 0
    let dist = Number(p.dist) || 0
    dist += speed * speedMult
    if (dist > maxD || !Number.isFinite(dist)) dist = 0
    p.dist = dist
    const x = cx + Math.cos(angle) * dist
    const y = cy + Math.sin(angle) * dist
    const alpha = Math.max(0, 1 - dist / maxD)
    // 三阶段配色：1 绿 / 2 金 / 3 绿金紫混合，背景更丰富
    let fill = `rgba(52, 211, 153, ${0.5 * alpha})`
    if (_cachedPhase === 2) fill = `rgba(251, 191, 36, ${0.45 * alpha})`
    else if (_cachedPhase === 3) {
      const r = i % 3
      if (r === 0) fill = `rgba(167, 139, 250, ${0.4 * alpha})`
      else if (r === 1) fill = `rgba(251, 191, 36, ${0.45 * alpha})`
      else fill = `rgba(52, 211, 153, ${0.5 * alpha})`
    }
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.arc(x, y, 2, 0, Math.PI * 2)
    ctx.fill()
  }

  particleRafId = requestAnimationFrame(drawParticles)
}

function resizeParticleCanvas() {
  const canvas = particleCanvasRef.value
  if (!canvas) return
  const dpr = window.devicePixelRatio || 1
  const w = window.innerWidth
  const h = window.innerHeight
  canvas.width = w * dpr
  canvas.height = h * dpr
  canvas.style.width = `${w}px`
  canvas.style.height = `${h}px`
  const ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)
}

// ─── Lifecycle ──────────────────────────────────────────────────────────────
onMounted(() => {
  initParticles()
  resizeParticleCanvas()
  window.addEventListener('resize', resizeParticleCanvas)
  particleRafId = requestAnimationFrame(drawParticles)
})

onUnmounted(() => {
  window.removeEventListener('resize', resizeParticleCanvas)
  if (particleRafId != null) cancelAnimationFrame(particleRafId)
  if (autoIntervalId) clearInterval(autoIntervalId)
  if (completeTimeoutId) clearTimeout(completeTimeoutId)
})

defineExpose({
  getAnchorRect() {
    return fishRef.value?.getBoundingClientRect?.() ?? null
  },
})
</script>

<template>
  <div class="relative h-full w-full overflow-hidden bg-[#0a0a0f]">
    <!-- 底层渐变：绿/金/紫晕 + 四角暗角，背景更有层次 -->
    <div
      class="absolute inset-0 pointer-events-none"
      aria-hidden="true"
      style="
        background:
          radial-gradient(ellipse 100% 85% at 50% 115%, rgba(52, 211, 153, 0.16) 0%, transparent 48%),
          radial-gradient(ellipse 75% 90% at 18% 25%, rgba(251, 191, 36, 0.08) 0%, transparent 45%),
          radial-gradient(ellipse 75% 90% at 82% 18%, rgba(167, 139, 250, 0.08) 0%, transparent 45%),
          radial-gradient(ellipse 55% 70% at 0% 50%, rgba(5, 5, 12, 0.5) 0%, transparent 55%),
          radial-gradient(ellipse 55% 70% at 100% 50%, rgba(5, 5, 12, 0.5) 0%, transparent 55%),
          linear-gradient(180deg, rgba(10, 10, 15, 0.5) 0%, transparent 28%, transparent 72%, rgba(15, 23, 42, 0.55) 100%);
      "
    />
    <!-- Particle warp canvas (behind fish) -->
    <canvas
      ref="particleCanvasRef"
      class="absolute inset-0 block h-full w-full"
      style="left: 0; top: 0; width: 100%; height: 100%; contain: strict;"
      aria-hidden="true"
    />

    <!-- HUD: top center merit counter + 简短说明 -->
    <div class="absolute left-0 right-0 top-0 z-10 flex flex-col items-center pt-6">
      <div
        class="rounded-xl border border-white/10 bg-black/40 px-5 py-2.5 backdrop-blur-sm"
        :class="[phase === 2 ? 'border-zen-gold/30' : 'border-zen-green/30']"
        style="box-shadow: inset 0 1px 0 rgba(255,255,255,0.05);"
      >
        <div
          class="font-mono text-2xl tabular-nums tracking-wider transition-colors duration-300"
          :class="[
            phase === 2 ? 'text-zen-gold' : 'text-zen-green',
            meritPop ? 'animate-[counter-pop_0.22s_ease-out]' : '',
          ]"
          :style="phase === 2 ? { textShadow: '0 0 12px #fcd34d, 0 0 28px rgba(251,191,36,0.35)' } : { textShadow: '0 0 12px var(--zen-green-glow), 0 0 28px rgba(52,211,153,0.35)' }"
        >
          {{ String(store.meritCount).padStart(4, '0') }} / {{ MERIT_TARGET }}
        </div>
      </div>
      <p class="mt-2.5 rounded-lg border border-white/5 bg-black/30 px-3 py-1.5 font-mono text-xs text-white/50 backdrop-blur-sm">
        敲木鱼积功德 · 满 {{ MERIT_TARGET }} 解锁祝福星空
      </p>
    </div>

    <!-- Center: Wooden Fish (Muyu) – soul-spark visual anchor; large hit area for touch -->
    <div
      ref="fishRef"
      class="absolute left-1/2 top-1/2 z-10 flex min-h-[100px] min-w-[100px] -translate-x-1/2 -translate-y-1/2 cursor-pointer select-none touch-manipulation items-center justify-center"
      :class="{ 'pointer-events-none': completed }"
      @mousedown="onFishDown"
      @mouseup="onFishUp"
      @mouseleave="onFishUp"
      @touchstart.passive="onFishDown"
      @touchend.passive="onFishUp"
      @touchcancel.passive="onFishUp"
      @click="onFishClick"
    >
      <div
        class="flex items-center justify-center transition-all duration-150 ease-out-back"
        :class="[
          fishPressed ? 'scale-85' : 'scale-100',
          phase === 2 ? 'text-zen-gold' : 'text-zen-green',
          phase === 3 ? 'animate-pulse' : '',
        ]"
        :style="{
          filter: fishPressed
            ? 'drop-shadow(0 0 28px currentColor) drop-shadow(0 0 48px currentColor) brightness(1.15)'
            : 'drop-shadow(0 0 12px currentColor)',
          transition: 'transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.12s ease-out, color 0.3s ease',
        }"
      >
        <!-- 宗师版：万象莲华·机械木鱼 (Cyber Lotus Mandala Muyu)，尺寸减半 -->
        <svg
          viewBox="0 0 160 160"
          width="100"
          height="100"
          fill="none"
          stroke="currentColor"
          class="transition-all duration-300"
          style="filter: drop-shadow(0 0 15px currentColor);"
        >
          <defs>
            <linearGradient id="grand-core-glow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style="stop-color: #fcd34d; stop-opacity: 1" />
              <stop offset="50%" style="stop-color: #ffffff; stop-opacity: 1" />
              <stop offset="100%" style="stop-color: #34d399; stop-opacity: 1" />
            </linearGradient>
            <linearGradient id="armor-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" style="stop-color: currentColor; stop-opacity: 0.1" />
              <stop offset="100%" style="stop-color: currentColor; stop-opacity: 0.25" />
            </linearGradient>
            <mask id="ring-mask">
              <circle cx="80" cy="80" r="70" stroke="white" stroke-width="2" stroke-dasharray="8 4" />
            </mask>
            <filter id="blur-2" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="1" />
            </filter>
          </defs>
          <g opacity="0.4" stroke="currentColor" stroke-width="1">
            <animateTransform attributeName="transform" type="rotate" from="0 80 80" to="360 80 80" dur="20s" repeatCount="indefinite" />
            <circle cx="80" cy="80" r="68" stroke-dasharray="2 4" />
            <circle cx="80" cy="80" r="72" stroke-dasharray="10 10" opacity="0.5" />
            <path d="M80 10 V 15 M 80 145 V 150 M 10 80 H 15 M 145 80 H 150" stroke-width="2" />
          </g>
          <g stroke="currentColor" stroke-width="2" stroke-linejoin="round">
            <path d="M80 140 C 120 140 140 110 140 75 C 140 35 110 15 80 15 C 50 15 20 35 20 75 C 20 110 40 140 80 140 Z" fill="url(#armor-gradient)" />
            <path d="M40 75 Q 40 45 60 35 M 100 35 Q 120 45 120 75 M 120 75 Q 120 105 100 115 M 60 115 Q 40 105 40 75" stroke-width="1.5" stroke-opacity="0.5" fill="none" />
            <path d="M70 15 V 25 M 90 15 V 25" stroke-width="2" stroke-linecap="round" />
          </g>
          <g transform="translate(0, 5)">
            <g filter="url(#blur-2)">
              <path d="M40 80 H 120" stroke="url(#grand-core-glow)" stroke-width="10" stroke-linecap="round">
                <animate attributeName="stroke-opacity" values="0.6;1;0.6" dur="2s" repeatCount="indefinite" />
              </path>
              <path d="M80 45 V 80" stroke="url(#grand-core-glow)" stroke-width="10" stroke-linecap="round">
                <animate attributeName="stroke-opacity" values="0.6;1;0.6" dur="2s" repeatCount="indefinite" />
              </path>
            </g>
            <path d="M40 80 H 120 M 80 45 V 80" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-opacity="0.9" />
          </g>
          <circle cx="60" cy="55" r="2" fill="currentColor">
            <animate attributeName="cy" values="55;53;55" dur="3s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.4;1;0.4" dur="3s" repeatCount="indefinite" />
          </circle>
          <circle cx="100" cy="55" r="2" fill="currentColor">
            <animate attributeName="cy" values="55;57;55" dur="2.5s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.4;1;0.4" dur="2.5s" repeatCount="indefinite" />
          </circle>
        </svg>
      </div>
    </div>

    <!-- HUD: bottom status bar -->
    <div class="absolute bottom-0 left-0 right-0 z-10 flex justify-center pb-6">
      <div
        class="rounded-xl border px-4 py-2.5 font-mono text-sm backdrop-blur-sm"
        :class="phase === 2 ? 'border-zen-gold/30 bg-amber-950/30 text-zen-gold' : 'border-zen-green/30 bg-black/50 text-zen-green'"
        style="box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), 0 0 20px rgba(0,0,0,0.2);"
      >
        积德节奏：<span class="font-bold">{{ speedLabel }}</span>
      </div>
    </div>

    <!-- Floating texts：几十种祝福语，更大更明显，GSAP 驱动 -->
    <div class="pointer-events-none absolute inset-0 z-20 overflow-hidden" style="contain: layout;">
      <div
        v-for="t in floatTexts"
        :key="t.id"
        :id="`float-${t.id}`"
        class="absolute left-0 top-0 font-mono text-base font-extrabold will-change-transform whitespace-nowrap md:text-lg"
        :class="phase === 2 ? 'text-zen-gold' : 'text-zen-green'"
        :style="{
          left: `${t.x}px`,
          top: `${t.y}px`,
          transform: 'translate(-50%, 0)',
          textShadow: '0 0 8px currentColor, 0 0 16px currentColor, 0 0 24px currentColor, 0 2px 4px rgba(0,0,0,0.5)',
        }"
      >
        {{ t.text }}
      </div>
    </div>

    <!-- Whiteout overlay (on complete)：轻微放大 + 淡入 -->
    <Transition
      enter-active-class="animate-whiteout-bloom"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-500 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="whiteout"
        class="absolute inset-0 z-30 bg-[#fafaf8] origin-center"
        aria-hidden="true"
        style="background: linear-gradient(180deg, #fafaf8 0%, #f5f5f0 100%);"
      />
    </Transition>
  </div>
</template>

<style scoped>
.float-move,
.float-enter-active,
.float-leave-active {
  transition: opacity 0.1s ease-out;
}
.float-leave-to {
  opacity: 0;
}
</style>
