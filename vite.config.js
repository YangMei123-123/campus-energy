import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  // GitHub Pages 部署路径：仓库名是什么就填什么
  // 如果你的仓库名是 campus-energy，填 '/campus-energy/'
  // 如果是 用户名.github.io 格式，填 '/'
  base: '/campus-energy/',
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  server: {
    port: 3000,
    open: true
  },
  build: {
    // 目标浏览器，现代语法减小体积
    target: 'es2020',
    // 小于此阈值的资源内联为 base64，减少 HTTP 请求
    assetsInlineLimit: 8192,
    // CSS 代码分割
    cssCodeSplit: true,
    // sourcemap 仅开发环境需要
    sourcemap: false,
    // 分包策略：将大型依赖拆分为独立 chunk，利于浏览器缓存
    rollupOptions: {
      output: {
        manualChunks: {
          'echarts': ['echarts'],
          'axios': ['axios'],
          'vue-vendor': ['vue', 'vue-router']
        }
      }
    },
    // chunk 大小警告阈值（KB）
    chunkSizeWarningLimit: 500,
    // 使用 esbuild 压缩（比 terser 快 20-40 倍，且无需额外依赖）
    minify: 'esbuild',
    // 生产环境移除 console 和 debugger
    esbuild: {
      drop: ['console', 'debugger'],
      legalComments: 'none'
    }
  }
})
