import { reactive, readonly } from 'vue'

const state = reactive({
  currentStage: 0,
  meritCount: 0,
  audioUnlocked: false,
  soulPosition: { x: 0, y: 0 },
})

/**
 * Global game state for CyberZen 2026.
 * currentStage: 0 = Gate, 1 = Zen, 2 = 渡(Crossing), 3 = Destiny
 */
export function useGameStore() {
  return readonly(state)
}

/**
 * Mutable actions — use this when you need to update state.
 * Keeps store logic in one place.
 */
export function useGameStoreActions() {
  return {
    setStage(stage) {
      if (typeof stage === 'number' && stage >= 0 && stage <= 3) {
        state.currentStage = stage
      }
    },
    setMeritCount(count) {
      state.meritCount = typeof count === 'number' ? Math.max(0, count) : 0
    },
    addMerit(delta = 1) {
      state.meritCount = Math.max(0, state.meritCount + (typeof delta === 'number' ? delta : 1))
    },
    setAudioUnlocked(unlocked) {
      state.audioUnlocked = Boolean(unlocked)
    },
    setSoulPosition(x, y) {
      state.soulPosition.x = typeof x === 'number' ? x : state.soulPosition.x
      state.soulPosition.y = typeof y === 'number' ? y : state.soulPosition.y
    },
    setSoulPositionObj(pos) {
      if (pos && typeof pos === 'object') {
        if (typeof pos.x === 'number') state.soulPosition.x = pos.x
        if (typeof pos.y === 'number') state.soulPosition.y = pos.y
      }
    },
  }
}
