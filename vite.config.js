import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // 根路径，避免安卓/微信内置浏览器解析 ./ 出错导致白屏
  base: '/',
  plugins: [vue()],
})
