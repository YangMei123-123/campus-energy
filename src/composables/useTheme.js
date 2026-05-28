import { ref, watch } from 'vue'

const isDark = ref(true)

// 初始化主题（延迟到首次调用，避免模块顶层同步 localStorage/DOM 操作阻塞首屏）
let initialized = false
const initTheme = () => {
  if (initialized) return
  initialized = true

  const savedTheme = localStorage.getItem('theme')
  if (savedTheme) {
    isDark.value = savedTheme === 'dark'
  }
  applyTheme()
}

const applyTheme = () => {
  document.documentElement.setAttribute('data-theme', isDark.value ? 'dark' : 'light')
}

// 监听主题变化，持久化
watch(isDark, (val) => {
  localStorage.setItem('theme', val ? 'dark' : 'light')
  applyTheme()
})

export function useTheme() {
  initTheme()

  const toggleTheme = () => {
    isDark.value = !isDark.value
  }

  return {
    isDark,
    toggleTheme
  }
}

export default useTheme
