/**
 * CyberZen 2026 — Audio Manager
 * BGM 极简：单音氛围，不抢戏。点击反馈由各组件音效负责。
 */

import { ref, watch } from 'vue'

let audioCtx = null
let masterGain = null
let ambientOsc = null
let ambientGain = null

const FADE_DURATION = 1.5
const AMBIENT_VOLUME = 0.018

function getCtx() {
  if (audioCtx) return audioCtx
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  audioCtx = new Ctx()
  masterGain = audioCtx.createGain()
  masterGain.connect(audioCtx.destination)
  masterGain.gain.value = 1
  return audioCtx
}

function stopAll() {
  try {
    if (!audioCtx) return
    const t = audioCtx.currentTime + 0.2
    if (ambientGain) ambientGain.gain.linearRampToValueAtTime(0, t)
  } catch (_) {}
}

// 全阶段统一：单音柔和氛围，无旋律无和弦
function startAmbient() {
  const ctx = getCtx()
  if (!ctx || !masterGain) return
  stopAll()
  const t = ctx.currentTime
  ambientOsc = ctx.createOscillator()
  ambientGain = ctx.createGain()
  ambientOsc.type = 'sine'
  ambientOsc.frequency.setValueAtTime(220, t)
  ambientGain.gain.setValueAtTime(0, t)
  ambientOsc.connect(ambientGain)
  ambientGain.connect(masterGain)
  ambientOsc.start(t)
  ambientGain.gain.linearRampToValueAtTime(AMBIENT_VOLUME, t + FADE_DURATION)
}

/** 通用点击音：短促单音，按钮/操作反馈 */
export function playClick() {
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.type = 'sine'
  osc.frequency.setValueAtTime(587.33, now)
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(0.1, now + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
  osc.start(now)
  osc.stop(now + 0.14)
}

/** 阶段切换：短促双音，反馈明确 */
export function playStageChime() {
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  ;[523.25, 783.99].forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + i * 0.06)
    gain.gain.setValueAtTime(0, now + i * 0.06)
    gain.gain.linearRampToValueAtTime(0.12, now + i * 0.06 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.2)
    osc.start(now + i * 0.06)
    osc.stop(now + i * 0.06 + 0.22)
  })
}

/**
 * Use in App or root. Pass currentStage (0 Gate, 1 Zen, 2 渡, 3 Destiny).
 * On stage change: fade out previous, fade in new.
 */
export function useAudioManager(currentStageRef) {
  const isReady = ref(false)

  function playForStage(stage) {
    if (stage === 0 || stage === 1 || stage === 2 || stage === 3) startAmbient()
    else stopAll()
  }

  watch(
    currentStageRef,
    (stage) => {
      playForStage(stage)
      isReady.value = true
    },
    { immediate: true }
  )

  return { isReady, playForStage, stopAll }
}
