<script setup>
import { ref } from 'vue'
const uid = ref('gs-' + Math.random().toString(36).slice(2, 10))
defineProps({
  size: { type: [Number, String], default: 32 },
  variant: { type: String, default: 'gold' },
  breathe: { type: Boolean, default: true },
})
</script>

<template>
  <svg
    class="inline-block shrink-0 text-zen-gold"
    :class="variant === 'purple' && 'text-zen-purple-soft'"
    :viewBox="'0 0 ' + 24 + ' ' + 24"
    :width="size"
    :height="size"
    fill="none"
    stroke="currentColor"
    stroke-width="1.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    style="filter: drop-shadow(0 0 6px currentColor);"
    aria-hidden="true"
  >
    <defs>
      <linearGradient :id="uid + '-gold'" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color: #fcd34d; stop-opacity: 1" />
        <stop offset="100%" style="stop-color: #34d399; stop-opacity: 0.95" />
      </linearGradient>
      <linearGradient :id="uid + '-purple'" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color: #c4b5fd; stop-opacity: 1" />
        <stop offset="100%" style="stop-color: #a78bfa; stop-opacity: 0.95" />
      </linearGradient>
    </defs>
    <g v-if="breathe" opacity="0.7">
      <animate attributeName="opacity" values="0.5;0.9;0.5" dur="2.2s" repeatCount="indefinite" />
      <circle cx="12" cy="12" r="10" stroke-dasharray="3 4" />
    </g>
    <circle v-else cx="12" cy="12" r="10" stroke-dasharray="3 4" opacity="0.5" />
    <path
      :fill="variant === 'purple' ? 'url(#' + uid + '-purple)' : 'url(#' + uid + '-gold)'"
      stroke="none"
      d="M12 4 L14.5 10.5 L21 12 L14.5 13.5 L12 20 L9.5 13.5 L3 12 L9.5 10.5 Z"
    />
    <path
      d="M12 4 L14.5 10.5 L21 12 L14.5 13.5 L12 20 L9.5 13.5 L3 12 L9.5 10.5 Z"
      fill="none"
      stroke="currentColor"
      stroke-width="0.8"
      opacity="0.9"
    />
  </svg>
</template>
