<script setup>
import { ref, watch, nextTick, onMounted } from 'vue'
import Howler from 'howler'
import gsap from 'gsap'
import { useGameStore, useGameStoreActions } from './composables/useGameStore'
import { useAudioManager, playStageChime } from './composables/useAudioManager'
import GateStage from './components/GateStage.vue'
import ZenStage from './components/ZenStage.vue'
import CrossingStage from './components/CrossingStage.vue'
import DestinyStage from './components/DestinyStage.vue'
import Preloader from './components/Preloader.vue'
import ReceiveBlessing from './components/ReceiveBlessing.vue'

const store = useGameStore()
const { setStage } = useGameStoreActions()

// 对方打开分享链接时：显示「收祝福」惊喜页
const receiveMode = ref(false)
const receiveFrom = ref('')
const receiveTo = ref('')
const receiveMsg = ref('')
function initReceiveMode() {
  try {
    const params = new URLSearchParams(window.location.search)
    if (params.get('mode') !== 'receive') return
    receiveFrom.value = decodeURIComponent(params.get('from') || '').trim()
    receiveTo.value = decodeURIComponent(params.get('to') || '').trim()
    receiveMsg.value = decodeURIComponent(params.get('msg') || '').trim()
    receiveMode.value = true
  } catch (_) {}
}

// Ref for audio manager (must be a ref that stays in sync with store.currentStage)
const stageForAudio = ref(0)
watch(
  () => store.currentStage,
  (v) => { stageForAudio.value = v },
  { immediate: true }
)
useAudioManager(stageForAudio)

// Stage refs (only the current stage is mounted due to v-if)
const gateStageRef = ref(null)
const zenStageRef = ref(null)
const crossingStageRef = ref(null)
const destinyStageRef = ref(null)
const soulSparkRef = ref(null)

const soulSparkVisible = ref(false)

function rectCenter(r) {
  if (!r) return null
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

function runSoulSparkTransition(fromStage, toStage) {
  const getStart = () => {
    if (fromStage === 0) return gateStageRef.value?.getAnchorRect?.()
    if (fromStage === 1) return zenStageRef.value?.getAnchorRect?.()
    if (fromStage === 2) return crossingStageRef.value?.getAnchorRect?.()
    return null
  }
  const startRect = getStart()
  const start = rectCenter(startRect ?? undefined)
  const el = soulSparkRef.value

  if (el && start) {
    soulSparkVisible.value = true
    gsap.set(el, { x: start.x, y: start.y, xPercent: -50, yPercent: -50, scale: 0.4, force3D: true })
    playStageChime()
    gsap.to(el, { scale: 1, duration: 0.28, ease: 'back.out(1.5)', overwrite: true })
  }

  setStage(toStage)

  nextTick(() => {
    const getEnd = () => {
      if (toStage === 1) return zenStageRef.value?.getAnchorRect?.()
      if (toStage === 2) return crossingStageRef.value?.getAnchorRect?.()
      if (toStage === 3) return destinyStageRef.value?.getAnchorRect?.()
      return null
    }
    const endRect = getEnd()
    const end = rectCenter(endRect ?? undefined)

    if (!el || !end) {
      soulSparkVisible.value = false
      return
    }

    gsap.to(el, {
      x: end.x,
      y: end.y,
      duration: 1.5,
      ease: 'power3.inOut',
      force3D: true,
      onComplete: () => {
        gsap.to(el, {
          scale: 0,
          duration: 0.2,
          ease: 'power2.in',
          force3D: true,
          onComplete: () => {
            soulSparkVisible.value = false
          },
        })
      },
    })
  })
}

function handleGateComplete() {
  runSoulSparkTransition(0, 1)
}

function handleZenComplete() {
  runSoulSparkTransition(1, 2)
}

function handleCrossingComplete() {
  runSoulSparkTransition(2, 3)
}

// 全局音频守护：任何点击/触摸都尝试唤醒 AudioContext（防止 iOS 等静音）
function unlockAudioGlobal() {
  try {
    if (typeof Howler !== 'undefined' && Howler.ctx && Howler.ctx.state === 'suspended') {
      Howler.ctx.resume()
    }
  } catch (_) {}
}
onMounted(() => {
  initReceiveMode()
  window.addEventListener('touchstart', unlockAudioGlobal, { passive: true })
  window.addEventListener('click', unlockAudioGlobal, { passive: true })
})
</script>

<template>
  <div class="relative h-[100dvh] w-full overflow-hidden bg-[#0a0a0f] font-mono">
    <!-- 对方通过分享链接打开：直接进入「收祝福」惊喜页 -->
    <ReceiveBlessing
      v-if="receiveMode"
      :from="receiveFrom"
      :to="receiveTo"
      :msg="receiveMsg"
    />

    <!-- 自己玩：预加载 + 三阶段 -->
    <template v-else>
    <!-- Preloader -->
    <Preloader @done="() => {}" />

    <!-- Stage stack（淡入淡出过渡） -->
    <Transition name="stage">
      <div
        v-if="store.currentStage === 0"
        key="stage-0"
        class="absolute inset-0 z-10"
        aria-label="门 Stage"
      >
        <GateStage ref="gateStageRef" :on-complete="handleGateComplete" />
      </div>
    </Transition>
    <Transition name="stage">
      <div
        v-if="store.currentStage === 1"
        key="stage-1"
        class="absolute inset-0 z-10"
        aria-label="禅 Stage"
      >
        <ZenStage ref="zenStageRef" :on-complete="handleZenComplete" />
      </div>
    </Transition>
    <Transition name="stage">
      <div
        v-if="store.currentStage === 2"
        key="stage-2"
        class="absolute inset-0 z-10"
        aria-label="渡 Stage"
      >
        <CrossingStage ref="crossingStageRef" :on-complete="handleCrossingComplete" />
      </div>
    </Transition>
    <Transition name="stage">
      <div
        v-if="store.currentStage === 3"
        key="stage-3"
        class="absolute inset-0 z-10"
        aria-label="命 Stage"
      >
        <DestinyStage ref="destinyStageRef" />
      </div>
    </Transition>

    <!-- Soul Spark: 交互层最高，跨阶段飞行动画（GPU 加速）+ 内部能量核心 -->
    <div
      ref="soulSparkRef"
      id="soul-spark"
      class="pointer-events-none fixed left-0 top-0 z-[60] h-5 w-5 rounded-full transition-opacity duration-300 ease-out"
      :class="[soulSparkVisible ? 'opacity-100 will-change-transform' : 'opacity-0']"
      aria-hidden="true"
      style="
        transform: translateZ(0);
        background: radial-gradient(circle, rgba(110, 231, 183, 0.98) 0%, rgba(52, 211, 153, 0.5) 45%, transparent 72%);
        box-shadow: 0 0 20px rgba(52, 211, 153, 0.7), 0 0 40px rgba(52, 211, 153, 0.35);
      "
    >
      <div
        class="absolute inset-[25%] rounded-full bg-white opacity-90 animate-pulse"
        style="box-shadow: 0 0 10px rgba(255,255,255,0.8);"
      />
    </div>

    <!-- Global cyberpunk overlay: noise, vignette, scanlines -->
    <div
      class="pointer-events-none fixed inset-0 z-50"
      aria-hidden="true"
    >
      <!-- Noise grain -->
      <div
        class="absolute inset-0 opacity-[0.03]"
        style="
          background-image: url('data:image/svg+xml,%3Csvg viewBox=%220 0 256 256%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%224%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E');
          background-repeat: repeat;
        "
      />
      <!-- Vignette（带极淡紫/绿边，与各阶段呼应） -->
      <div
        class="absolute inset-0"
        style="
          background: radial-gradient(ellipse 80% 80% at 50% 50%, transparent 40%, rgba(15,10,20,0.55) 80%, rgba(30,27,75,0.3) 100%);
        "
      />
      <!-- Scanlines -->
      <div
        class="absolute inset-0 opacity-[0.035]"
        style="
          background: repeating-linear-gradient(
            0deg,
            transparent,
            transparent 2px,
            rgba(0,0,0,0.12) 2px,
            rgba(0,0,0,0.12) 4px
          );
        "
      />
    </div>
    </template>
  </div>
</template>

<style scoped>
.stage-enter-active,
.stage-leave-active {
  transition: opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1), transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}
.stage-enter-from {
  opacity: 0;
  transform: scale(0.98);
}
.stage-leave-to {
  opacity: 0;
  transform: scale(1.02);
}
.stage-enter-to,
.stage-leave-from {
  opacity: 1;
  transform: scale(1);
}
</style>
