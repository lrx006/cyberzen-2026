<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import gsap from 'gsap'
import confetti from 'canvas-confetti'
import { useGameStore } from '../composables/useGameStore'
import { playClick } from '../composables/useAudioManager'
import GrandmasterStar from './GrandmasterStar.vue'

const store = useGameStore()
const anchorRef = ref(null)

// ─── Blessings（科技梗 + 新年祝福，更多新年元素）────────────────────────────
const BLESSINGS = [
  '404: Bad Luck Not Found',
  'Money Overflow',
  'Git Push Force: Happiness',
  'Latency: 0ms',
  '2026年：发量惊人',
  '桃花运：溢出',
  '功德圆满',
  'Bug-1，烦恼-1',
  'Cache Hit: Good Fortune',
  'Deploy Success: Every Sprint',
  'Merge Conflict: Resolved',
  'Stack Overflow: Wisdom',
  'Async Await: Patience Rewarded',
  'Type-Safe Love',
  '年终奖：不 404',
  '需求：永远少一点',
  'PR：秒过',
  '生产环境：稳如老狗',
  '摸鱼：合法化',
  '新年快乐，万事如意',
  '马年大吉，马到成功',
  '财源广进，步步高升',
  '心想事成，吉祥如意',
  '阖家幸福，岁岁平安',
  '前程似锦，好运连连',
  '五福临门，六六大顺',
  '福星高照，喜气洋洋',
  '马年行大运，代码无 Bug',
  '加薪又升职，脱单在望',
]

// ─── 祝福星：散落星点，点击揭晓祝福，无连线无星座 ─────────────────────────────
const BLESSING_STAR_POSITIONS = [
  { x: 20, y: 25 }, { x: 45, y: 18 }, { x: 72, y: 22 }, { x: 85, y: 38 },
  { x: 78, y: 55 }, { x: 55, y: 62 }, { x: 28, y: 58 }, { x: 15, y: 45 },
  { x: 38, y: 42 }, { x: 62, y: 40 }, { x: 50, y: 52 }, { x: 35, y: 68 },
]
const stars = ref([])
const usedBlessingIndices = new Set()

function createStars() {
  const list = []
  for (let i = 0; i < BLESSING_STAR_POSITIONS.length; i++) {
    const p = BLESSING_STAR_POSITIONS[i]
    let bidx = Math.floor(Math.random() * BLESSINGS.length)
    if (usedBlessingIndices.size < BLESSINGS.length) {
      while (usedBlessingIndices.has(bidx)) bidx = (bidx + 1) % BLESSINGS.length
      usedBlessingIndices.add(bidx)
    }
    list.push({
      id: i,
      top: p.y,
      left: p.x,
      blessing: BLESSINGS[bidx],
      delay: Math.random() * 0.3,
    })
  }
  stars.value = list
}

// 周围随机小星星（纯装饰，不点击）
const tinyStars = ref([])
function createTinyStars() {
  const list = []
  const occupied = new Set(BLESSING_STAR_POSITIONS.map((p) => `${Math.round(p.x / 5)}_${Math.round(p.y / 5)}`))
  for (let i = 0; i < 48; i++) {
    let x = Math.random() * 92 + 4
    let y = Math.random() * 88 + 6
    const key = `${Math.round(x / 5)}_${Math.round(y / 5)}`
    if (occupied.has(key)) continue
    occupied.add(key)
    list.push({
      id: `tiny-${i}`,
      left: x,
      top: y,
      size: 1.5 + Math.random() * 2,
      opacity: 0.15 + Math.random() * 0.35,
      delay: Math.random() * 2,
    })
  }
  tinyStars.value = list
}

// ─── GSAP: 星星入场动画 ────────────────────────────────────────────────────
const starRefs = ref([])
onMounted(() => {
  createStars()
  createTinyStars()
  setTimeout(() => {
    starRefs.value.forEach((el, i) => {
      if (!el) return
      const star = stars.value[i]
      const delay = (star?.delay ?? 0) + i * 0.06
      gsap.fromTo(
        el,
        { opacity: 0, scale: 0.3, rotation: -12 },
        { opacity: 1, scale: 1, rotation: 0, duration: 0.7, delay, ease: 'back.out(1.4)' }
      )
    })
  }, 150)
})

// ─── Blessing modal (glassmorphism + typewriter) ───────────────────────────
const modalOpen = ref(false)
const modalBlessing = ref('')
const typewriterText = ref('')
let typewriterTimer = null

function playChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const now = ctx.currentTime
    ;[523.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + i * 0.05)
      gain.gain.setValueAtTime(0, now + i * 0.05)
      gain.gain.linearRampToValueAtTime(0.14, now + i * 0.05 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.25)
      osc.start(now + i * 0.05)
      osc.stop(now + i * 0.05 + 0.27)
    })
  } catch (_) {}
}

function startTypewriter(fullText) {
  if (typewriterTimer) clearInterval(typewriterTimer)
  typewriterText.value = ''
  let i = 0
  typewriterTimer = setInterval(() => {
    if (i >= fullText.length) {
      clearInterval(typewriterTimer)
      typewriterTimer = null
      return
    }
    typewriterText.value = fullText.slice(0, i + 1)
    i += 1
  }, 50)
}

// 已点亮的星星 id 集合，用于区分已查看 / 未查看
const litStarIds = ref(new Set())

function openBlessing(star) {
  litStarIds.value = new Set([...litStarIds.value, star.id])
  modalBlessing.value = star.blessing
  modalOpen.value = true
  playChime()
  startTypewriter(star.blessing)
}

function closeModal() {
  playClick()
  modalOpen.value = false
  if (typewriterTimer) {
    clearInterval(typewriterTimer)
    typewriterTimer = null
  }
}

// ─── Soul Report Card：面向朋友的新年祝福（称号 / 关键词 / 宜忌 / 禅语）────
const RANKS = [
  '福星高照', '心想事成', '吉祥如意', '万事顺意',
  '平安喜乐', '阖家幸福', '岁岁平安', '年年有余',
  '马到成功', '一马当先', '马年大吉', '前程似锦',
  '喜气洋洋', '六六大顺', '八方来财', '五福临门',
]
const KEYWORDS = [
  '财富', '桃花', '平安', '健康', '幸福', '团圆', '喜乐', '顺遂',
  '脱单', '暴富', '好运', '贵人', '团圆', '美满', '如意', '安康',
]
const LUCKY_NUMBERS = ['6', '8', '18', '66', '88', '168', '2026', '366']
const DO_LIST = [
  '早睡早起', '常回家看看', '多陪家人', '约朋友聚聚',
  '发红包', '吃顿好的', '出门走走', '许个心愿',
  '晒晒太阳', '读本好书', '喝杯热茶', '笑口常开',
]
const AVOID_LIST = [
  '熬夜伤身', '生气伤肝', '久坐不动', '暴饮暴食',
  '宅家不出', '冷落亲友', '透支身体', '忘记感恩',
]
const QUOTES = [
  '心有所愿，岁有所成。',
  '平安是福，健康是金。',
  '常怀感恩，自有喜乐。',
  '与人为善，福气自来。',
  '慢下来，才能看见风景。',
  '家人闲坐，灯火可亲。',
  '马年行大运，心想事自成。',
  '新年新气象，好运连连来。',
  '愿你所求皆如愿。',
  '日日是好日，年年是好年。',
]

const reportVisible = ref(false)
const reportRank = ref('')
const reportKeyword = ref('')
const reportLucky = ref('')
const reportDo = ref('')
const reportAvoid = ref('')
const reportQuote = ref('')
const reportStars = ref(0)  // 1–5 运势指数

function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

function fireConfettiFromCorners() {
  const duration = 1200
  const end = Date.now() + duration
  const run = (side) => {
    confetti({
      particleCount: 3,
      angle: side === 'left' ? 60 : 120,
      spread: 55,
      origin: { x: side === 'left' ? 0 : 1, y: 1 },
      colors: ['#a855f7', '#22c55e', '#fbbf24', '#fff'],
    })
  }
  run('left')
  run('right')
  const interval = setInterval(() => {
    if (Date.now() > end) {
      clearInterval(interval)
      return
    }
    run('left')
    run('right')
  }, 80)
}

function generateReport() {
  playClick()
  reportRank.value = randomPick(RANKS)
  reportKeyword.value = randomPick(KEYWORDS)
  reportLucky.value = randomPick(LUCKY_NUMBERS)
  reportDo.value = randomPick(DO_LIST)
  reportAvoid.value = randomPick(AVOID_LIST)
  reportQuote.value = randomPick(QUOTES)
  reportStars.value = 1 + Math.floor(Math.random() * 5)
  reportVisible.value = true
  fireConfettiFromCorners()
}

function closeReport() {
  playClick()
  reportVisible.value = false
}

const totalMerit = computed(() => store.meritCount)

// ─── 许愿签：写一句新年愿望 + 封存反馈 ───────────────────────────────────────
const wishVisible = ref(false)
const wishInput = ref('')
const userWish = ref('')
const wishJustSealed = ref(false)  // 刚提交后显示「已封存」反馈
let wishSealedTimer = null

function playSealChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const now = ctx.currentTime
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + i * 0.04)
      gain.gain.setValueAtTime(0, now + i * 0.04)
      gain.gain.linearRampToValueAtTime(0.12, now + i * 0.04 + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.3)
      osc.start(now + i * 0.04)
      osc.stop(now + i * 0.04 + 0.32)
    })
  } catch (_) {}
}

function openWish() {
  playClick()
  wishVisible.value = true
  wishInput.value = userWish.value || ''
  if (wishSealedTimer) clearTimeout(wishSealedTimer)
  wishJustSealed.value = false
}
function submitWish() {
  const t = wishInput.value?.trim() || ''
  if (!t) {
    wishVisible.value = false
    return
  }
  userWish.value = t
  wishVisible.value = false
  if (wishSealedTimer) clearTimeout(wishSealedTimer)
  wishJustSealed.value = true
  playSealChime()
  confetti({ particleCount: 12, spread: 60, origin: { y: 0.4 }, colors: ['#a78bfa', '#fbbf24', '#34d399'] })
  wishSealedTimer = setTimeout(() => {
    wishJustSealed.value = false
    wishSealedTimer = null
  }, 2200)
}
function closeWish() {
  wishVisible.value = false
}

// ─── 来自 lrx 的祝福：从多风格祝福语里随机抽几句组合 ─────────────────────────────
const shareModalOpen = ref(false)
const shareDisplayText = ref('')

const LRX_BLESSING_POOL = [
  '祝你马年：脱贫脱单不脱发，发财发福不发膘！发际线和存款一起逆势上扬！',
  '马年到了，祝你的烦恼像被「马赛克」一样模糊掉，好运像「马达」一样停不下来！',
  '新的一年，愿你：马甲线说有就有，购物车想清就清，对象——哎，这个随缘，反正发财最重要！',
  '不必追求「一马当先」，只要按照自己的步调，走得坚定快乐就好。马年快乐，愿你自由如风。',
  '世界很大，人海茫茫，很高兴我们依然并肩同行。新的一年，愿你的生活有马背上的洒脱，也有归途中的温暖。',
  '愿你以梦为马，随处可栖。希望2026年，你能继续做那个眼里有光、心中有火的自己。',
  '鲜衣怒马少年时，不负韶华行且知。愿你历尽千帆，归来仍是少年。马年大吉！',
  '以此启程，马踏春风。愿你前路坦荡，万事胜意，所求皆如愿，所行皆坦途。',
  '春风得意马蹄疾，一日看尽长安花。祝你在新的一年里，才华与运气共舞，梦想与现实相拥。',
  '祝你马年：系统 0 Warning，生活 0 Bug。发量 ++，体重 --，薪资指数增长！',
  '2026 部署成功！愿你的快乐如 while(true) 循环，好运如 const 常量不可修改，烦恼直接 sudo rm -rf。',
  '检测到马年好运补丁，正在安装... 100%！祝你算力全开，不仅能 Run 出代码，更能 Run 出精彩人生！',
]

function pickRandomBlessings(count = 3) {
  const shuffled = [...LRX_BLESSING_POOL].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count).join('\n\n')
}

function openShareModal() {
  playClick()
  shareDisplayText.value = pickRandomBlessings(3)
  shareModalOpen.value = true
}
function closeShareModal() {
  playClick()
  shareModalOpen.value = false
}

// 背景星点位置（伪随机，避免重叠）
function dotStyle(i) {
  const seed = (i * 17 + 31) % 100
  const x = (seed * 7 + 13) % 100
  const y = (seed * 11 + 23) % 100
  const size = 1 + (i % 3)
  return {
    left: `${x}%`,
    top: `${y}%`,
    width: `${size}px`,
    height: `${size}px`,
    opacity: 0.15 + (i % 5) * 0.05,
  }
}

onUnmounted(() => {
  if (typewriterTimer) clearInterval(typewriterTimer)
  if (wishSealedTimer) clearTimeout(wishSealedTimer)
})

defineExpose({
  getAnchorRect() {
    return anchorRef.value?.getBoundingClientRect?.() ?? null
  },
})
</script>

<template>
  <div
    class="relative min-h-[100dvh] w-full overflow-hidden"
    style="background: linear-gradient(180deg, #0f172a 0%, #1e1b4b 35%, #312e81 60%, #0a0a0f 100%);"
  >
    <!-- 背景：第二层渐变 + 中心光晕，更有层次 -->
    <div
      class="pointer-events-none absolute inset-0"
      aria-hidden="true"
      style="
        background:
          radial-gradient(ellipse 80% 60% at 50% 20%, rgba(167, 139, 250, 0.12) 0%, transparent 50%),
          radial-gradient(ellipse 100% 80% at 50% 80%, rgba(251, 191, 36, 0.06) 0%, transparent 55%),
          radial-gradient(ellipse 70% 50% at 20% 50%, rgba(30, 27, 75, 0.4) 0%, transparent 50%),
          radial-gradient(ellipse 70% 50% at 80% 50%, rgba(30, 27, 75, 0.4) 0%, transparent 50%);
      "
    />
    <!-- 背景：微弱星点装饰 -->
    <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <span v-for="i in 24" :key="'dot-' + i" class="star-dot absolute rounded-full bg-white/20" :style="dotStyle(i)" />
    </div>
    <!-- 宗师版：六道轮回·数据方舟 (Six Paths Data Ark)，背景层 -->
    <div class="pointer-events-none absolute bottom-0 left-1/2 z-0 -translate-x-1/2 translate-y-8 opacity-70" aria-hidden="true">
      <svg
        viewBox="0 0 180 140"
        width="240"
        height="186"
        fill="none"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="text-zen-purple-soft/90"
        style="filter: drop-shadow(0 0 12px currentColor);"
      >
        <defs>
          <linearGradient id="holo-sail" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style="stop-color: currentColor; stop-opacity: 0.8" />
            <stop offset="100%" style="stop-color: currentColor; stop-opacity: 0" />
          </linearGradient>
          <linearGradient id="thrust-stream" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style="stop-color: #fff; stop-opacity: 0.9" />
            <stop offset="100%" style="stop-color: currentColor; stop-opacity: 0" />
          </linearGradient>
          <filter id="thrust-blur" x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="1" />
          </filter>
        </defs>
        <g stroke-width="1.5" stroke-opacity="0.3">
          <path d="M10 110 Q 50 100 90 110 T 170 110" stroke-dasharray="4 2">
            <animate attributeName="d" values="M10 110 Q 50 100 90 110 T 170 110;M10 110 Q 50 120 90 110 T 170 110;M10 110 Q 50 100 90 110 T 170 110" dur="4s" repeatCount="indefinite" />
          </path>
          <path d="M20 120 Q 60 110 100 120 T 160 120" stroke-dasharray="2 4" opacity="0.5" />
        </g>
        <g stroke-width="2">
          <path d="M30 75 L 45 100 H 125 L 140 80" fill="currentColor" fill-opacity="0.05" />
          <path d="M40 75 H 120" stroke-width="2" />
          <path d="M45 100 L 40 75 M 125 100 L 120 75" stroke-width="1" />
          <path d="M55 88 H 115" stroke-width="1" stroke-opacity="0.6" />
        </g>
        <g transform="translate(140, 75)">
          <circle r="18" stroke-width="2" />
          <circle r="14" stroke-width="1" opacity="0.6" stroke-dasharray="4 2" />
          <g>
            <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="3s" repeatCount="indefinite" />
            <path d="M0 -14 V 14 M -14 0 H 14 M -10 -10 L 10 10 M 10 -10 L -10 10" stroke-width="1.5" />
          </g>
          <path d="M18 0 H 40" stroke="url(#thrust-stream)" stroke-width="8" opacity="0.8" filter="url(#thrust-blur)">
            <animate attributeName="stroke-width" values="8;6;8" dur="0.5s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.8;0.4;0.8" dur="0.5s" repeatCount="indefinite" />
          </path>
        </g>
        <g transform="translate(80, 75)">
          <path d="M0 0 V -55" stroke-width="2.5" />
          <path d="M-20 -45 H 10" stroke-width="2" />
          <path d="M-20 -45 V -15 L -5 -25 V -45" fill="url(#holo-sail)" stroke-width="1" />
          <path d="M-5 -45 V -20 L 10 -30 V -45" fill="url(#holo-sail)" stroke-width="1" opacity="0.8" />
          <circle cy="-55" r="3" fill="currentColor">
            <animate attributeName="opacity" values="1;0.2;1" dur="1.5s" repeatCount="indefinite" />
          </circle>
        </g>
      </svg>
    </div>

    <!-- 顶部：说明 + 许愿，紧凑留出星空区域 -->
    <header class="relative z-10 px-3 pt-4 pb-2 sm:px-4 sm:pt-5">
      <div class="mx-auto max-w-md rounded-xl border border-white/10 bg-slate-900/40 px-4 py-3 text-center backdrop-blur-sm" style="box-shadow: inset 0 1px 0 rgba(255,255,255,0.06);">
        <h1 class="font-serif text-lg font-bold tracking-wide text-amber-100/95 sm:text-xl">
          功德圆满 · 祝福星空
        </h1>
        <p class="mt-1.5 font-mono text-[11px] text-zen-purple-soft/90 sm:text-xs leading-relaxed">
          点击每颗 <span class="text-zen-purple-soft">✦</span> 揭晓祝福
        </p>
        <div class="mx-auto mt-2 h-px w-20 bg-gradient-to-r from-transparent via-zen-purple/50 to-transparent" />
      </div>

      <!-- 许愿签 -->
      <div class="mt-3 flex flex-col items-center gap-1.5">
        <button
          v-if="!userWish && !wishVisible"
          type="button"
          class="font-mono text-xs text-zen-purple-soft/70 underline decoration-dotted underline-offset-2 transition hover:text-zen-purple-soft active:scale-95 active:opacity-80"
          @click="openWish"
        >
          写一句新年愿望 →
        </button>
        <div v-else-if="wishVisible" class="flex w-full max-w-xs flex-col gap-2 px-4">
          <input
            v-model="wishInput"
            type="text"
            maxlength="40"
            placeholder="输入愿望，最多 40 字"
            class="rounded-lg border border-zen-purple/40 bg-slate-900/60 px-3 py-2 font-mono text-sm text-white placeholder:text-white/40 focus:border-zen-purple focus:outline-none focus:ring-1 focus:ring-zen-purple/50"
            @keydown.enter="submitWish"
          />
          <div class="flex gap-2">
            <button
              type="button"
              class="flex-1 rounded-lg border border-zen-purple/50 bg-zen-purple/20 py-1.5 font-mono text-xs text-zen-purple-soft transition-transform active:scale-[0.97]"
              @click="submitWish"
            >
              许愿
            </button>
            <button
              type="button"
              class="rounded-lg border border-white/20 py-1.5 px-3 font-mono text-xs text-white/60 transition-transform active:scale-[0.97]"
              @click="closeWish"
            >
              收起
            </button>
          </div>
        </div>
        <!-- 刚提交后：封存反馈（音效 + 轻量礼花已在上方逻辑中） -->
        <template v-else-if="wishJustSealed">
          <Transition
            enter-active-class="transition duration-300 ease-out"
            enter-from-class="opacity-0 scale-95"
            enter-to-class="opacity-100 scale-100"
            leave-active-class="transition duration-250 ease-in"
            leave-from-class="opacity-100"
            leave-to-class="opacity-0"
          >
            <div
              class="wish-sealed-feedback flex max-w-xs flex-col items-center gap-2 rounded-xl border border-zen-gold/50 bg-amber-950/50 px-5 py-4 shadow-[0_0_24px_rgba(251,191,36,0.2)]"
            >
              <GrandmasterStar :size="36" variant="gold" :breathe="true" />
              <p class="font-mono text-sm font-medium text-zen-gold">愿望已封存</p>
              <p class="text-center font-mono text-xs text-amber-200/80">已写入马年星图，将随灵魂报告一同保存</p>
            </div>
          </Transition>
        </template>
        <div
          v-else-if="userWish"
          class="max-w-xs rounded-xl border border-zen-gold/40 bg-amber-950/40 px-4 py-2.5 text-center font-mono text-xs text-amber-200 shadow-[inset_0_1px_0_rgba(251,191,36,0.1)]"
        >
          <span class="text-amber-500/80">你的愿望：</span>{{ userWish }}
          <button
            type="button"
            class="ml-2 text-zen-gold/80 underline underline-offset-1 transition hover:text-zen-gold active:opacity-70"
            @click="openWish"
          >
            修改
          </button>
        </div>
      </div>
    </header>

    <!-- Soul Spark anchor (center) -->
    <div ref="anchorRef" class="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2" aria-hidden="true" />
    <!-- 周围随机小星星（装饰） -->
    <div
      v-for="s in tinyStars"
      :key="s.id"
      class="tiny-star pointer-events-none absolute rounded-full bg-white"
      :style="{
        left: s.left + '%',
        top: s.top + '%',
        width: s.size + 'px',
        height: s.size + 'px',
        opacity: s.opacity,
        animationDelay: s.delay + 's',
      }"
      aria-hidden="true"
    />
    <!-- 祝福星：宗师版 SVG 星形 + 外圈光环，点亮时金色呼吸 -->
    <button
      v-for="(star, index) in stars"
      :key="'star-' + star.id"
      :ref="(el) => { if (el) starRefs[index] = el }"
      type="button"
      class="star-btn absolute z-10 cursor-pointer select-none touch-manipulation outline-none transition-transform duration-150 ease-out hover:scale-130 active:scale-85 focus-visible:ring-2 focus-visible:ring-zen-purple focus-visible:ring-offset-2 focus-visible:ring-offset-[#1e1b4b] active:brightness-110"
      :class="{ 'star-btn--lit': litStarIds.has(star.id) }"
      :style="{
        top: `${star.top}%`,
        left: `${star.left}%`,
        width: '20px',
        height: '20px',
        transform: 'translate(-50%, -50%)',
        animation: index % 2 === 1 ? 'star-float 5s ease-in-out infinite 0.5s' : 'star-float 4s ease-in-out infinite',
      }"
      :aria-label="litStarIds.has(star.id) ? `已点亮 · 祝福 ${star.id + 1}` : `查看祝福 ${star.id + 1}`"
      @click="openBlessing(star)"
    >
      <svg
        class="block h-full w-full"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1"
        stroke-linecap="round"
        stroke-linejoin="round"
        :class="litStarIds.has(star.id) ? 'text-zen-gold' : 'text-zen-purple-soft'"
        style="filter: drop-shadow(0 0 6px currentColor);"
      >
        <circle
          cx="12"
          cy="12"
          r="10"
          stroke-dasharray="3 4"
          :opacity="litStarIds.has(star.id) ? 0.7 : 0.4"
        >
          <animate v-if="litStarIds.has(star.id)" attributeName="opacity" values="0.5;0.9;0.5" dur="2s" repeatCount="indefinite" />
        </circle>
        <path
          d="M12 5 L13.5 10.5 L19 11 L14.5 14.5 L15.5 20 L12 17 L8.5 20 L9.5 14.5 L5 11 L10.5 10.5 Z"
          :fill="litStarIds.has(star.id) ? 'rgba(251,191,36,0.95)' : 'rgba(167,139,250,0.9)'"
          stroke="none"
        />
        <path
          d="M12 5 L13.5 10.5 L19 11 L14.5 14.5 L15.5 20 L12 17 L8.5 20 L9.5 14.5 L5 11 L10.5 10.5 Z"
          fill="none"
          stroke="currentColor"
          stroke-width="0.8"
          opacity="0.9"
        />
      </svg>
    </button>

    <!-- Blessing modal：点击反馈足，弹窗带缩放 -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-220 ease-out"
        enter-from-class="opacity-0 scale-95"
        enter-to-class="opacity-100 scale-100"
        leave-active-class="transition duration-180 ease-in"
        leave-from-class="opacity-100 scale-100"
        leave-to-class="opacity-0 scale-95"
      >
        <div
          v-if="modalOpen"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="新年祝福"
          @click.self="closeModal"
        >
          <div
            class="max-w-sm rounded-2xl border-2 border-zen-purple/40 bg-slate-900/90 px-6 py-5 shadow-2xl backdrop-blur-xl"
            style="box-shadow: 0 0 0 1px rgba(255,255,255,0.08), 0 8px 32px rgba(0,0,0,0.45), 0 0 56px rgba(167, 139, 250, 0.15), inset 0 1px 0 rgba(255,255,255,0.06);"
          >
            <p class="mb-2 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zen-purple-soft/80">
              <GrandmasterStar :size="18" variant="purple" :breathe="false" />
              你抽到的祝福
            </p>
            <p class="min-h-[2.5rem] font-mono text-base leading-relaxed text-slate-100">
              {{ typewriterText }}<span v-if="typewriterText.length < modalBlessing.length" class="animate-pulse text-zen-purple-soft">|</span>
            </p>
            <button
              type="button"
              class="mt-4 w-full rounded-lg border border-zen-purple/40 bg-zen-purple/15 py-2.5 font-mono text-sm text-zen-purple-soft transition hover:bg-zen-purple/25 active:scale-[0.95] focus:outline-none focus:ring-2 focus:ring-zen-purple/50"
              @click="closeModal"
            >
              收下祝福
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Soul Report Card (premium certificate) -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-250 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="reportVisible"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="马年灵魂报告"
          @click.self="closeReport"
        >
          <div
            class="relative max-w-md rounded-2xl border-2 border-zen-gold/80 bg-gradient-to-b from-amber-950/98 to-slate-950/98 px-8 py-10 shadow-2xl animate-modal-enter"
            style="box-shadow: 0 0 0 1px rgba(251, 191, 36, 0.15), 0 0 48px rgba(251, 191, 36, 0.15), inset 0 1px 0 rgba(255,255,255,0.08);"
          >
            <div class="pointer-events-none absolute inset-0 rounded-2xl border border-zen-gold/20" aria-hidden="true" />
            <h2 class="mb-1 text-center font-serif text-2xl font-bold tracking-wide text-amber-100">
              马年灵魂报告
            </h2>
            <p class="mb-4 text-center font-mono text-xs text-amber-500/70">
              根据你的功德与节奏生成的新年小结
            </p>

            <dl class="space-y-3 font-mono text-sm">
              <div class="flex justify-between border-b border-amber-500/20 pb-2">
                <dt class="text-amber-400/90">累计功德</dt>
                <dd class="font-bold tabular-nums text-white">{{ totalMerit }}+</dd>
              </div>
              <div class="flex justify-between border-b border-amber-500/20 pb-2">
                <dt class="text-amber-400/90">节奏称号</dt>
                <dd class="font-bold text-amber-100">{{ reportRank }}</dd>
              </div>
              <div class="flex justify-between border-b border-amber-500/20 pb-2">
                <dt class="text-amber-400/90">马年关键词</dt>
                <dd class="font-bold text-zen-gold">{{ reportKeyword }}</dd>
              </div>
              <div class="flex justify-between border-b border-amber-500/20 pb-2">
                <dt class="text-amber-400/90">幸运数字</dt>
                <dd class="font-bold tabular-nums text-amber-200">{{ reportLucky }}</dd>
              </div>
              <div class="flex justify-between items-center border-b border-amber-500/20 pb-2">
                <dt class="text-amber-400/90">运势指数</dt>
                <dd class="flex gap-0.5" aria-label="运势五星">
                  <span v-for="i in 5" :key="i" class="text-lg leading-none" :class="i <= reportStars ? 'text-zen-gold' : 'text-amber-500/30'">★</span>
                </dd>
              </div>
              <div class="flex justify-between border-b border-amber-500/20 pb-2">
                <dt class="text-amber-400/90">新年宜</dt>
                <dd class="font-medium text-emerald-300/95">{{ reportDo }}</dd>
              </div>
              <div class="flex justify-between border-b border-amber-500/20 pb-2">
                <dt class="text-amber-400/90">新年忌</dt>
                <dd class="font-medium text-rose-300/90">{{ reportAvoid }}</dd>
              </div>
            </dl>

            <div class="mt-4 rounded-lg border border-amber-500/20 bg-amber-950/40 px-3 py-2.5">
              <p class="text-center font-mono text-xs text-amber-400/80 mb-0.5">一句禅语</p>
              <p class="text-center font-serif text-sm italic leading-snug text-amber-100/95">「{{ reportQuote }}」</p>
            </div>

            <div v-if="userWish" class="mt-4 rounded-lg border border-zen-gold/30 bg-zen-gold/5 px-3 py-2">
              <p class="text-center font-mono text-xs text-zen-gold/80 mb-0.5">你的愿望</p>
              <p class="text-center font-mono text-sm text-amber-100/95">「{{ userWish }}」</p>
            </div>

            <p class="mt-4 text-center font-mono text-xs text-amber-500/60">
              — 马年星图 · 灵魂报告 —
            </p>
            <button
              type="button"
              class="mt-4 w-full rounded-lg border border-zen-gold/50 bg-zen-gold/10 py-2 font-mono text-sm text-amber-200 transition hover:bg-zen-gold/20 active:scale-[0.95] active:brightness-110"
              @click="closeReport"
            >
              收下祝福
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 底部：送祝福给你 + 生成灵魂报告，紧凑不抢星空 -->
    <div class="absolute bottom-0 left-0 right-0 z-10 flex flex-col items-center gap-3 pb-6 pt-4 px-4">
      <button
        type="button"
        class="w-full max-w-xs rounded-xl border-2 border-zen-green/70 bg-slate-900/60 px-5 py-3 font-mono text-sm font-medium tracking-wider text-zen-green shadow-[0_0_24px_rgba(52,211,153,0.25)] backdrop-blur-sm transition hover:border-zen-green hover:bg-zen-green/15 hover:shadow-[0_0_32px_rgba(52,211,153,0.35)] active:scale-[0.95] active:brightness-110"
        @click="openShareModal"
      >
        送祝福给你 →
      </button>
      <p class="font-mono text-xs text-white/50">
        生成你的马年灵魂报告（称号 · 关键词 · 新年宜忌）
      </p>
      <button
        type="button"
        class="w-full max-w-xs rounded-xl border-2 border-zen-purple/70 bg-slate-900/70 px-6 py-3.5 font-mono text-sm font-medium tracking-wider text-zen-purple-soft shadow-[0_0_24px_rgba(167,139,250,0.25),inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-sm transition-all duration-200 ease-out hover:border-zen-purple hover:bg-zen-purple/20 hover:shadow-[0_0_32px_rgba(167,139,250,0.35)] active:scale-[0.94] active:brightness-110"
        @click="generateReport"
      >
        [ 生成马年灵魂报告 ]
      </button>
    </div>

    <!-- 来自 lrx 的祝福：纯展示祝福语，不分享、不填昵称 -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition duration-180 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="shareModalOpen"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="来自lrx的祝福"
          @click.self="closeShareModal"
        >
          <div
            class="w-full max-w-sm rounded-2xl border-2 border-zen-green/50 bg-slate-900/95 px-5 py-6 shadow-2xl animate-modal-enter"
            style="box-shadow: 0 0 0 1px rgba(255,255,255,0.06), 0 0 48px rgba(52,211,153,0.2), inset 0 1px 0 rgba(255,255,255,0.05);"
          >
            <h3 class="mb-4 text-center font-mono text-sm font-medium tracking-wider text-zen-green">
              来自 lrx 的祝福
            </h3>
            <div class="rounded-xl border border-white/20 bg-slate-800/60 px-4 py-4 font-mono text-sm leading-relaxed text-slate-100 whitespace-pre-wrap">
              {{ shareDisplayText }}
            </div>
            <button
              type="button"
              class="mt-4 w-full rounded-lg border border-zen-green/50 bg-zen-green/20 py-2.5 font-mono text-sm text-zen-green transition hover:bg-zen-green/30 active:scale-[0.95]"
              @click="closeShareModal"
            >
              关闭
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.star-btn:hover svg {
  filter: drop-shadow(0 0 10px currentColor);
}
.star-btn--lit:hover svg {
  filter: drop-shadow(0 0 12px rgba(251, 191, 36, 0.9));
}
@keyframes star-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}
.star-dot {
  animation: star-twinkle 4s ease-in-out infinite;
}
.star-dot:nth-child(odd) {
  animation-delay: 0.5s;
}
@keyframes star-twinkle {
  0%, 100% { opacity: 0.15; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(1.2); }
}
.tiny-star {
  transform: translate(-50%, -50%);
  animation: tiny-star-twinkle 3s ease-in-out infinite;
}
@keyframes tiny-star-twinkle {
  0%, 100% { opacity: 0.2; transform: translate(-50%, -50%) scale(1); }
  50% { opacity: 0.5; transform: translate(-50%, -50%) scale(1.15); }
}
</style>
