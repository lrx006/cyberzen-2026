<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import Howler from 'howler'
import { useGameStoreActions } from '../composables/useGameStore'

const emit = defineEmits(['complete'])

const storeActions = useGameStoreActions()
const injectBtnRef = ref(null)

// 电影感代码雨：每列拖尾、头部高亮、偶发破裂 glitch
const canvasRef = ref(null)
const MATRIX_COLOR_LEFT = '#34d399'   // 翡翠绿
const MATRIX_COLOR_RIGHT = '#22d3ee'  // 青色
const CHARS = '0123456789ABCDEFabcdef{}[]();:=<>/\\|&*!@#$%^~`?+-_.'.split('')
const FONT_SIZE = 14
const TRAIL_LENGTH = 16  // 每列拖尾字符数，电影感
let matrixRafId = null
let columns = []
const matrixSpeedMult = ref(1)
let logicalWidth = 0
let glitchUntil = 0
const glitchActive = ref(false)
let surgeUntil = 0  // 数据涌动：短暂加速+提亮
let lastSurgeAt = 0
const gateBootDone = ref(false)  // 开场冷启动

const MAX_COLUMNS = 64
function initColumns() {
  columns = []
  const width = window.innerWidth
  const height = window.innerHeight
  logicalWidth = width
  const count = Math.min(MAX_COLUMNS, Math.max(24, Math.floor(width / (FONT_SIZE * 0.85))))
  const step = count > 1 ? width / (count - 1) : 0
  const pick = () => CHARS[Math.floor(Math.random() * CHARS.length)]
  for (let i = 0; i < count; i++) {
    const headY = Math.random() * height
    const trail = Array.from({ length: TRAIL_LENGTH }, () => pick())
    columns.push({
      x: count > 1 ? i * step : width / 2,
      headY,
      speed: 0.6 + Math.random() * 1.4,
      trail,
    })
  }
}

function drawMatrix() {
  const canvas = canvasRef.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  const w = canvas.width
  const h = canvas.height
  const halfLogical = logicalWidth / 2
  const now = Date.now()
  const inGlitch = now < glitchUntil
  const inSurge = now < surgeUntil
  const surgeMult = inSurge ? 1.8 : 1
  const surgeBright = inSurge ? 1.35 : 1

  // 每帧轻微擦除，保留拖尾残影
  ctx.fillStyle = inSurge ? 'rgba(10, 10, 15, 0.06)' : 'rgba(10, 10, 15, 0.12)'
  ctx.fillRect(0, 0, w, h)

  ctx.font = `600 ${FONT_SIZE}px monospace`
  ctx.textBaseline = 'top'

  const speedMult = matrixSpeedMult.value * surgeMult
  columns.forEach((col) => {
    const isLeft = col.x < halfLogical
    const baseColor = isLeft ? MATRIX_COLOR_LEFT : MATRIX_COLOR_RIGHT

    // 破裂感：偶发整列偏移 + 颜色闪烁
    let drawX = col.x
    if (inGlitch && Math.random() < 0.4) {
      drawX += (Math.random() - 0.5) * 6
      ctx.fillStyle = Math.random() < 0.3 ? 'rgba(255,80,80,0.9)' : baseColor
    } else {
      ctx.fillStyle = baseColor
    }

    // 从尾部往头部画：头部在最下方（headY），拖尾在上方
    const stepY = FONT_SIZE * 1.05
    for (let i = TRAIL_LENGTH - 1; i >= 0; i--) {
      const y = col.headY - (TRAIL_LENGTH - 1 - i) * stepY
      const t = (TRAIL_LENGTH - 1 - i) / (TRAIL_LENGTH - 1) // 0=尾部暗, 1=头部亮
      const alpha = 0.2 + 0.8 * t
      const isHead = i === TRAIL_LENGTH - 1
      if (isHead) {
        ctx.fillStyle = isLeft ? '#a7f3d0' : '#a5f3fc'
        ctx.globalAlpha = 1
        ctx.fillText(col.trail[i], drawX, y)
        ctx.globalAlpha = 0.4
        ctx.fillStyle = isLeft ? '#6ee7b7' : '#67e8f9'
        ctx.fillText(col.trail[i], drawX + 0.5, y + 0.5)
        ctx.globalAlpha = 1
      } else {
        const [r, g, b] = isLeft ? [52, 211, 153] : [34, 211, 238]
        ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, alpha * surgeBright)})`
        ctx.globalAlpha = 1
        ctx.fillText(col.trail[i], drawX, y)
      }
    }
    ctx.globalAlpha = 1

    col.headY += col.speed * speedMult
    if (col.headY > h + FONT_SIZE * 2) {
      col.headY = -FONT_SIZE * TRAIL_LENGTH
      col.trail.forEach((_, i) => { col.trail[i] = CHARS[Math.floor(Math.random() * CHARS.length)] })
    } else if (Math.random() < 0.02) {
      col.trail[Math.floor(Math.random() * TRAIL_LENGTH)] = CHARS[Math.floor(Math.random() * CHARS.length)]
    }
  })

  // 每隔 2.5～5 秒触发一次短 glitch
  if (!inGlitch && Math.random() < 0.002) {
    glitchUntil = now + 120 + Math.random() * 180
    glitchActive.value = true
    setTimeout(() => { glitchActive.value = false }, 320)
  }
  // 每隔 7～11 秒触发数据涌动（全屏加速+提亮）
  if (!inSurge && now - lastSurgeAt > 7000 && Math.random() < 0.0012) {
    surgeUntil = now + 480 + Math.random() * 200
    lastSurgeAt = now
  }

  matrixRafId = requestAnimationFrame(drawMatrix)
}

function resizeCanvas() {
  const canvas = canvasRef.value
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
  initColumns()
}

// Button state
const buttonState = ref('idle') // 'idle' | 'holding' | 'success'
const successFlash = ref(false)  // 成功瞬间全屏绿闪
const progress = ref(0)
const holdStartTime = ref(null)
let progressRafId = null
let holdingBeepInterval = null  // 长按音调逐渐升高
let audioUnlockedOnce = false

const HOLD_DURATION_MS = 3000

function unlockAudio() {
  if (audioUnlockedOnce) return
  audioUnlockedOnce = true
  try {
    if (Howler?.ctx && typeof Howler.ctx.resume === 'function') {
      Howler.ctx.resume()
    }
    const ctx = window.AudioContext || window.webkitAudioContext
    if (ctx) {
      const ac = new ctx()
      if (ac.resume) ac.resume()
    }
  } catch (_) {}
  storeActions.setAudioUnlocked(true)
}

function tickProgress() {
  if (buttonState.value !== 'holding' || !holdStartTime.value) return
  const elapsed = Date.now() - holdStartTime.value
  const p = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100)
  progress.value = p
  matrixSpeedMult.value = 1 + (p / 100) * 2.5  // 长按时代码雨加速至 3.5x
  if (p >= 100) {
    cancelProgressRaf()
    if (holdingBeepInterval) clearInterval(holdingBeepInterval)
    holdingBeepInterval = null
    matrixSpeedMult.value = 1
    successFlash.value = true
    holdStartTime.value = null
    setTimeout(() => {
      successFlash.value = false
      buttonState.value = 'success'
      setTimeout(() => emit('complete'), 380)
    }, 520)
    return
  }
  progressRafId = requestAnimationFrame(tickProgress)
}

function cancelProgressRaf() {
  if (progressRafId != null) {
    cancelAnimationFrame(progressRafId)
    progressRafId = null
  }
}

let holdAudioCtx = null
const GATE_SCALE = [130.81, 164.81, 196, 261.63]
function playRisingBeep() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return
  if (!holdAudioCtx) {
    holdAudioCtx = new Ctx()
    if (holdAudioCtx.resume) holdAudioCtx.resume()
  }
  const ctx = holdAudioCtx
  const p = progress.value / 100
  const idx = Math.min(3, Math.floor(p * 4))
  const freq = GATE_SCALE[idx]
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.frequency.setValueAtTime(freq, now)
  osc.type = 'sine'
  gain.gain.setValueAtTime(0.11, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
  osc.start(now)
  osc.stop(now + 0.11)
}

function startHold() {
  unlockAudio()
  if (buttonState.value === 'success') return
  buttonState.value = 'holding'
  holdStartTime.value = Date.now()
  progress.value = 0
  matrixSpeedMult.value = 1
  tickProgress()
  if (holdingBeepInterval) clearInterval(holdingBeepInterval)
  holdingBeepInterval = setInterval(() => {
    if (buttonState.value !== 'holding') return
    playRisingBeep()
  }, 350)
}

function endHold() {
  if (buttonState.value === 'success') return
  if (buttonState.value === 'holding') {
    cancelProgressRaf()
    if (holdingBeepInterval) clearInterval(holdingBeepInterval)
    holdingBeepInterval = null
    progress.value = 0
    matrixSpeedMult.value = 1
    buttonState.value = 'idle'
  }
  holdStartTime.value = null
}

onMounted(() => {
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
  matrixRafId = requestAnimationFrame(drawMatrix)
  setTimeout(() => { gateBootDone.value = true }, 400)
})

onUnmounted(() => {
  window.removeEventListener('resize', resizeCanvas)
  if (matrixRafId != null) cancelAnimationFrame(matrixRafId)
  cancelProgressRaf()
  if (holdingBeepInterval) clearInterval(holdingBeepInterval)
})

defineExpose({
  getAnchorRect() {
    return injectBtnRef.value?.getBoundingClientRect?.() ?? null
  },
})
</script>

<template>
  <div
    class="relative h-full w-full overflow-hidden bg-[#0a0a0f] gate-root"
    :class="{ 'gate-boot-done': gateBootDone }"
  >
    <!-- Matrix Code Rain -->
    <canvas
      ref="canvasRef"
      class="absolute inset-0 block h-full w-full"
      style="left: 0; top: 0; width: 100%; height: 100%; contain: strict;"
      aria-hidden="true"
    />
    <!-- 电影感叠加：暗角 + 绿/青晕 -->
    <div
      class="pointer-events-none absolute inset-0 gate-vignette"
      aria-hidden="true"
    />
    <!-- CRT 扫描线 -->
    <div
      class="pointer-events-none absolute inset-0 gate-scanlines"
      aria-hidden="true"
    />
    <!-- 胶片颗粒 -->
    <div
      class="pointer-events-none absolute inset-0 gate-grain"
      aria-hidden="true"
    />
    <!-- 破裂感 glitch：全屏闪 + 裂纹 -->
    <div
      v-show="glitchActive"
      class="pointer-events-none fixed inset-0 z-20 gate-glitch-burst"
      aria-hidden="true"
    />
    <!-- 垂直扫描波：一条亮线从上往下扫（实线移动） -->
    <div class="pointer-events-none absolute inset-0 z-[6] gate-sweep" aria-hidden="true">
      <div class="gate-sweep-line" />
    </div>
    <!-- 四角 HUD 框 -->
    <div class="gate-corner gate-corner-tl" :class="{ 'gate-corner-alert': glitchActive }" aria-hidden="true" />
    <div class="gate-corner gate-corner-tr" :class="{ 'gate-corner-alert': glitchActive }" aria-hidden="true" />
    <div class="gate-corner gate-corner-bl" :class="{ 'gate-corner-alert': glitchActive }" aria-hidden="true" />
    <div class="gate-corner gate-corner-br" :class="{ 'gate-corner-alert': glitchActive }" aria-hidden="true" />
    <!-- 底部状态行 -->
    <div class="absolute bottom-6 left-0 right-0 flex justify-center pointer-events-none z-10">
      <p class="gate-status font-mono text-[10px] tracking-[0.3em] text-zen-green/50">
        <span class="gate-status-cursor">_</span> 马年星图就绪 · 长按开启
      </p>
    </div>
    <!-- 中心呼吸光（按钮后方） -->
    <div class="gate-center-breath absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden="true" />
    <!-- Center button (anchor for Soul Spark 0→1) + 提示，上下居中一体 -->
    <div class="absolute inset-0 flex flex-col items-center justify-center gap-6 p-4">
      <div class="gate-btn-wrap relative flex flex-col items-center justify-center">
        <!-- 宗师版：按钮外围旋转法阵 + 呼吸光环 -->
        <svg
          class="pointer-events-none absolute text-zen-green"
          viewBox="0 0 100 100"
          width="280"
          height="280"
          fill="none"
          stroke="currentColor"
          stroke-width="1"
          style="filter: drop-shadow(0 0 6px currentColor);"
        >
          <g opacity="0.45" stroke-dasharray="6 8">
            <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="18s" repeatCount="indefinite" />
            <circle cx="50" cy="50" r="45" />
          </g>
          <g opacity="0.3" stroke-dasharray="3 6">
            <animateTransform attributeName="transform" type="rotate" from="360 50 50" to="0 50 50" dur="22s" repeatCount="indefinite" />
            <circle cx="50" cy="50" r="48" />
          </g>
          <g opacity="0.55">
            <animate attributeName="opacity" values="0.35;0.65;0.35" dur="2.5s" repeatCount="indefinite" />
            <circle cx="50" cy="50" r="42" stroke-width="0.8" stroke-dasharray="2 4" />
          </g>
        </svg>
        <button
          ref="injectBtnRef"
          type="button"
          class="gate-inject-btn select-none touch-manipulation relative min-h-[58px] min-w-[300px] max-w-[90vw] overflow-hidden rounded-md border-2 border-zen-green bg-[#08080c] px-8 py-4 text-center font-mono text-sm font-semibold tracking-[0.25em] text-zen-green outline-none transition-all duration-150 ease-out focus-visible:ring-2 focus-visible:ring-zen-green focus-visible:ring-offset-2 focus-visible:ring-offset-black active:scale-[0.98] active:brightness-110"
        :class="{
          'gate-inject-glow': buttonState === 'idle',
          'gate-hold-shake': buttonState === 'holding',
          '!scale-0 !opacity-0 !border-zen-green-glow !bg-white/95 !shadow-[0_0_48px_rgba(110,231,183,0.5)]': buttonState === 'success',
        }"
        :style="buttonState === 'success'
          ? { transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease-out' }
          : buttonState === 'holding'
            ? { boxShadow: '0 0 20px rgba(52, 211, 153, 0.35), inset 0 1px 0 rgba(52, 211, 153, 0.08)', transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease-out' }
            : { transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease-out' }"
        @mousedown.prevent="startHold"
        @mouseup="endHold"
        @mouseleave="endHold"
        @touchstart.prevent="startHold"
        @touchend.prevent="endHold"
        @touchcancel.prevent="endHold"
        @contextmenu.prevent
        aria-label="长按开启新年祝福，前往敲木鱼积功德"
      >
        <!-- Progress fill (while holding) -->
        <span
          class="absolute inset-0 right-auto rounded-l transition-[width] duration-100 ease-out"
          :style="{ width: `${progress}%`, background: 'linear-gradient(90deg, rgba(52, 211, 153, 0.18) 0%, rgba(110, 231, 183, 0.25) 100%)' }"
          aria-hidden="true"
        />
        <span class="relative z-10 block drop-shadow-[0_0_8px_rgba(52,211,153,0.7)]">[ 开启新年祝福 ]</span>
      </button>
      </div>
      <p class="gate-hint-glow rounded border border-zen-green/25 bg-black/50 px-5 py-2.5 text-center font-mono text-xs tracking-[0.2em] text-zen-green/90 backdrop-blur-sm shadow-[0_0_20px_rgba(52,211,153,0.08)]">
        长按开启 · 前往敲木鱼积功德
      </p>
    </div>
    <!-- 成功瞬间：绿闪 + 扩散光晕 -->
    <Transition
      enter-active-class="transition-opacity duration-150 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-400 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="successFlash"
        class="pointer-events-none fixed inset-0 z-30 gate-success-flash"
        aria-hidden="true"
      />
    </Transition>
    <Transition
      enter-active-class="gate-success-bloom-enter"
      leave-active-class="gate-success-bloom-leave"
    >
      <div
        v-if="successFlash"
        class="pointer-events-none fixed inset-0 z-[29] gate-success-bloom"
        aria-hidden="true"
      />
    </Transition>
  </div>
</template>

<style scoped>
/* 开场冷启动：从黑到显现 */
.gate-root {
  opacity: 0;
  transition: opacity 1s ease-out;
}
.gate-root.gate-boot-done {
  opacity: 1;
}

/* 电影感暗角 + 绿/青晕 */
.gate-vignette {
  background:
    radial-gradient(ellipse 70% 50% at 50% 0%, rgba(52, 211, 153, 0.05) 0%, transparent 45%),
    radial-gradient(ellipse 85% 65% at 50% 100%, rgba(34, 211, 238, 0.06) 0%, transparent 50%),
    radial-gradient(ellipse 50% 100% at 0% 50%, rgba(0, 0, 0, 0.55) 0%, transparent 55%),
    radial-gradient(ellipse 50% 100% at 100% 50%, rgba(0, 0, 0, 0.55) 0%, transparent 55%),
    radial-gradient(ellipse 100% 40% at 50% 0%, rgba(0, 0, 0, 0.3) 0%, transparent 50%),
    radial-gradient(ellipse 100% 40% at 50% 100%, rgba(0, 0, 0, 0.35) 0%, transparent 50%);
}

/* CRT 扫描线（边缘渐隐） */
.gate-scanlines {
  background: repeating-linear-gradient(
    0deg,
    transparent 0px,
    transparent 1px,
    rgba(0, 0, 0, 0.08) 2px
  );
  background-size: 100% 4px;
  opacity: 0.85;
  mask-image: linear-gradient(to bottom, transparent 0%, black 8%, black 92%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 8%, black 92%, transparent 100%);
}

/* 胶片颗粒 */
.gate-grain {
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-repeat: repeat;
  opacity: 0.06;
  mix-blend-mode: overlay;
}

/* 破裂感：全屏闪白 + 微位移，黑客入侵瞬间 */
@keyframes gate-glitch-burst {
  0% { opacity: 0; background: transparent; }
  8% { opacity: 1; background: rgba(255,255,255,0.12); }
  16% { opacity: 0; background: transparent; }
  24% { opacity: 0.6; background: rgba(52,211,153,0.08); }
  32% { opacity: 0; background: transparent; }
  100% { opacity: 0; background: transparent; }
}
.gate-glitch-burst {
  animation: gate-glitch-burst 0.28s steps(5) forwards;
}

/* 垂直扫描波：实体亮线从上往下扫，带尾迹 */
.gate-sweep {
  overflow: hidden;
}
.gate-sweep-line {
  position: absolute;
  left: 0;
  right: 0;
  width: 100%;
  height: 6px;
  top: 0;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(52, 211, 153, 0.25) 20%,
    rgba(110, 231, 183, 0.55) 50%,
    rgba(52, 211, 153, 0.25) 80%,
    transparent 100%
  );
  box-shadow:
    0 0 20px rgba(52, 211, 153, 0.4),
    0 0 40px rgba(52, 211, 153, 0.2);
  animation: gate-sweep-down 4.5s linear infinite;
}
@keyframes gate-sweep-down {
  0% { transform: translateY(-8px); }
  100% { transform: translateY(100vh); }
}

/* 四角 HUD 框 */
.gate-corner {
  position: absolute;
  width: 48px;
  height: 48px;
  border-color: rgba(52, 211, 153, 0.35);
  border-style: solid;
  border-width: 0;
  animation: gate-corner-pulse 2.5s ease-in-out infinite;
  pointer-events: none;
}
.gate-corner-tl { top: 20px; left: 20px; border-top-width: 2px; border-left-width: 2px; }
.gate-corner-tr { top: 20px; right: 20px; border-top-width: 2px; border-right-width: 2px; }
.gate-corner-bl { bottom: 20px; left: 20px; border-bottom-width: 2px; border-left-width: 2px; }
.gate-corner-br { bottom: 20px; right: 20px; border-bottom-width: 2px; border-right-width: 2px; }
@keyframes gate-corner-pulse {
  0%, 100% { opacity: 0.7; border-color: rgba(52, 211, 153, 0.3); }
  50% { opacity: 1; border-color: rgba(52, 211, 153, 0.5); }
}
/* 四角警报：glitch 时像真实警报灯，硬切明灭（亮-灭-亮-灭-亮） */
.gate-corner.gate-corner-alert {
  animation: gate-corner-alert-blink 0.3s steps(1) 1 forwards;
}
@keyframes gate-corner-alert-blink {
  0% {
    border-color: #dc2626;
    opacity: 1;
    box-shadow: 0 0 14px rgba(220, 38, 38, 0.9), 0 0 28px rgba(220, 38, 38, 0.45);
  }
  20% {
    border-color: rgba(185, 28, 28, 0.4);
    opacity: 0.45;
    box-shadow: 0 0 3px rgba(185, 28, 28, 0.25);
  }
  40% {
    border-color: #dc2626;
    opacity: 1;
    box-shadow: 0 0 14px rgba(220, 38, 38, 0.9), 0 0 28px rgba(220, 38, 38, 0.45);
  }
  60% {
    border-color: rgba(185, 28, 28, 0.4);
    opacity: 0.45;
    box-shadow: 0 0 3px rgba(185, 28, 28, 0.25);
  }
  80%, 100% {
    border-color: #dc2626;
    opacity: 1;
    box-shadow: 0 0 14px rgba(220, 38, 38, 0.9), 0 0 28px rgba(220, 38, 38, 0.45);
  }
}

/* 底部状态行 + 光标闪烁 */
.gate-status-cursor {
  animation: gate-blink 1s step-end infinite;
  opacity: 0.9;
}
@keyframes gate-blink {
  0%, 60% { opacity: 1; }
  61%, 100% { opacity: 0.15; }
}

/* 中心呼吸光（按钮后方） */
.gate-center-breath {
  background: radial-gradient(
    ellipse 50% 40% at 50% 50%,
    rgba(52, 211, 153, 0.06) 0%,
    rgba(34, 211, 238, 0.03) 35%,
    transparent 60%
  );
  animation: gate-breath 4s ease-in-out infinite;
}
@keyframes gate-breath {
  0%, 100% { opacity: 0.6; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.02); }
}

/* 按钮外圈：idle 时扫描光带旋转 */
.gate-btn-wrap::before {
  content: '';
  position: absolute;
  inset: -4px;
  border-radius: 12px;
  background: conic-gradient(
    from 0deg,
    transparent 0deg,
    rgba(52, 211, 153, 0.12) 60deg,
    rgba(110, 231, 183, 0.4) 180deg,
    rgba(52, 211, 153, 0.12) 300deg,
    transparent 360deg
  );
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  padding: 2px;
  animation: gate-scan-rotate 5s linear infinite;
  pointer-events: none;
}
@keyframes gate-scan-rotate {
  to { transform: rotate(360deg); }
}

/* 右侧按钮：呼吸式边框光晕 */
@keyframes gate-inject-glow {
  0%, 100% {
    box-shadow: 0 0 24px rgba(52, 211, 153, 0.45), 0 0 48px rgba(52, 211, 153, 0.12), inset 0 1px 0 rgba(52, 211, 153, 0.12);
    border-color: rgba(52, 211, 153, 0.95);
  }
  50% {
    box-shadow: 0 0 36px rgba(52, 211, 153, 0.7), 0 0 72px rgba(52, 211, 153, 0.2), inset 0 1px 0 rgba(52, 211, 153, 0.2);
    border-color: rgba(110, 231, 183, 1);
  }
}
.gate-inject-glow {
  animation: gate-inject-glow 2s ease-in-out infinite;
}

/* 提示文案：透明度与发光脉动（更明显） */
@keyframes gate-hint-glow {
  0%, 100% {
    opacity: 0.8;
    text-shadow: 0 0 10px rgba(52, 211, 153, 0.2);
  }
  50% {
    opacity: 1;
    text-shadow: 0 0 18px rgba(52, 211, 153, 0.45);
  }
}
.gate-hint-glow {
  animation: gate-hint-glow 2.2s ease-in-out infinite;
}

/* 长按时轻微抖动（比全局 shake 柔和） */
@keyframes gate-hold-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-1px); }
  75% { transform: translateX(1px); }
}
.gate-hold-shake {
  animation: gate-hold-shake 0.5s ease-in-out infinite;
}

/* 成功瞬间：全屏绿闪 */
.gate-success-flash {
  background: radial-gradient(
    ellipse 80% 80% at 50% 50%,
    rgba(110, 231, 183, 0.5) 0%,
    rgba(52, 211, 153, 0.25) 40%,
    transparent 70%
  );
}
/* 成功瞬间：中心扩散光晕 */
.gate-success-bloom {
  background: radial-gradient(
    circle at 50% 50%,
    rgba(255, 255, 255, 0.25) 0%,
    rgba(110, 231, 183, 0.15) 25%,
    transparent 55%
  );
  transform: scale(0.3);
  opacity: 0;
}
.gate-success-bloom-enter-active {
  animation: gate-success-bloom-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.gate-success-bloom-leave-active {
  animation: gate-success-bloom-out 0.4s ease-out forwards;
}
@keyframes gate-success-bloom-in {
  0% { transform: scale(0.3); opacity: 0; }
  50% { opacity: 1; }
  100% { transform: scale(1.4); opacity: 0.6; }
}
@keyframes gate-success-bloom-out {
  to { opacity: 0; transform: scale(1.5); }
}
</style>
