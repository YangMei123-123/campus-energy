import { createRouter, createWebHistory } from 'vue-router'
import { apiService } from '@/api'

// 路由懒加载：按需分包，减少首屏体积
// webpackChunkName 在 Vite 中对应生成可读的 chunk 文件名，便于调试和缓存策略
const HomeView = () => import(/* webpackChunkName: "home" */ '@/views/HomeView.vue')
const BuildingListView = () => import(/* webpackChunkName: "buildings" */ '@/views/BuildingListView.vue')
const BuildingDetailView = () => import(/* webpackChunkName: "building-detail" */ '@/views/BuildingDetailView.vue')
const AnalysisView = () => import(/* webpackChunkName: "analysis" */ '@/views/AnalysisView.vue')
const SuggestionsView = () => import(/* webpackChunkName: "suggestions" */ '@/views/SuggestionsView.vue')

const routes = [
  {
    path: '/',
    name: 'Home',
    component: HomeView,
    meta: { title: '首页总览' }
  },
  {
    path: '/buildings',
    name: 'BuildingList',
    component: BuildingListView,
    meta: { title: '教学楼管理' }
  },
  {
    path: '/buildings/:id',
    name: 'BuildingDetail',
    component: BuildingDetailView,
    meta: { title: '楼栋详情' }
  },
  {
    path: '/analysis',
    name: 'Analysis',
    component: AnalysisView,
    meta: { title: '能耗分析' }
  },
  {
    path: '/suggestions',
    name: 'Suggestions',
    component: SuggestionsView,
    meta: { title: '节能建议' }
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

// 路由守卫：更新页面标题 + 预加载教学楼列表数据
router.beforeEach((to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 校园能耗平台` : '校园能耗平台'

  // 当用户即将进入页面时，提前开始请求数据
  // 组件 onMounted 中会再次请求，浏览器/axios 缓存或重复请求会被合并
  if (to.name === 'BuildingList') {
    apiService.getBuildings().catch(() => {})
  }
  if (to.name === 'Home') {
    apiService.getTodayData().catch(() => {})
    apiService.getBuildings().catch(() => {})
    apiService.getDailyTrend(7).catch(() => {})
    apiService.getHourlyData().catch(() => {})
    apiService.getBuildingComparison().catch(() => {})
  }

  next()
})

export default router
