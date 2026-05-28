<template>
  <div class="home-view">
    <div class="page-header">
      <h2 class="page-title">数据总览</h2>
      <span class="page-subtitle">Campus Energy Dashboard</span>
    </div>
    
    <!-- 数据卡片区域：骨架屏确保 LCP 元素首屏立即可见 -->
    <div v-if="loading" class="data-cards">
      <div v-for="n in 4" :key="n" class="data-card-skeleton">
        <div class="skeleton-header">
          <div class="skeleton-icon"></div>
          <div class="skeleton-title"></div>
        </div>
        <div class="skeleton-value"></div>
        <div class="skeleton-change"></div>
      </div>
    </div>

    <div v-else class="data-cards">
      <DataCard
        title="今日用电量"
        :value="todayData.totalElectricity"
        unit="kWh"
        :change="todayData.electricityChange"
        :icon="ICONS.electric"
        :decimals="1"
      />
      <DataCard
        title="今日用水量"
        :value="todayData.totalWater"
        unit="m³"
        :change="todayData.waterChange"
        :icon="ICONS.water"
        :decimals="1"
      />
      <DataCard
        title="在线设备"
        :value="onlineCount"
        unit="台"
        :icon="ICONS.device"
      />
      <DataCard
        title="用电峰值"
        :value="todayData.peakValue"
        unit="kW"
        :icon="ICONS.peak"
        :decimals="1"
      />
    </div>

    <!-- 图表区域：数据返回后再渲染，减少初始 DOM 和 JS 负担 -->
    <div v-if="!loading" class="charts-grid">
      <div class="chart-card main-chart">
        <div class="chart-header">
          <h3 class="chart-title">近7天能耗趋势</h3>
          <div class="chart-tabs">
            <button 
              :class="{ active: trendType === 'electricity' }"
              @click="trendType = 'electricity'"
            >用电量</button>
            <button 
              :class="{ active: trendType === 'water' }"
              @click="trendType = 'water'"
            >用水量</button>
          </div>
        </div>
        <LineChart :option="trendChartOption" height="320px" />
      </div>
      
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">今日用电分布</h3>
        </div>
        <LineChart :option="hourlyChartOption" height="280px" />
      </div>
      
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">教学楼用电排行</h3>
        </div>
        <LineChart :option="rankingChartOption" height="280px" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, defineAsyncComponent } from 'vue'
import { apiService } from '@/api'
import { ICONS } from '@/assets/icons'
import DataCard from '@/components/DataCard.vue'

// 图表组件异步加载：首页首屏不加载 ECharts，等数据返回后再动态导入
// 这样首页初始 bundle 不包含 echarts，FCP 大幅提升
const LineChart = defineAsyncComponent(() => import('@/components/charts/LineChart.vue'))

const todayData = ref({
  totalElectricity: 0,
  totalWater: 0,
  electricityChange: 0,
  waterChange: 0,
  peakValue: 0
})

const buildings = ref([])
const dailyTrend = ref([])
const hourlyData = ref([])
const rankingData = ref([])
const trendType = ref('electricity')
const onlineCount = ref(0)
const loading = ref(true)

// 获取数据
const loadData = async () => {
  loading.value = true
  try {
    const [todayRes, buildingsRes, trendRes, hourlyRes, rankingRes] = await Promise.all([
      apiService.getTodayData(),
      apiService.getBuildings(),
      apiService.getDailyTrend(7),
      apiService.getHourlyData(),
      apiService.getBuildingComparison()
    ])

    todayData.value = todayRes.data
    buildings.value = buildingsRes.data
    dailyTrend.value = trendRes.data
    hourlyData.value = hourlyRes.data
    rankingData.value = rankingRes.data
    onlineCount.value = buildingsRes.data.filter(b => b.status === 'online').length
  } catch (error) {
    console.error('加载数据失败:', error)
  } finally {
    loading.value = false
  }
}

// 能耗趋势图表配置
const trendChartOption = computed(() => {
  const data = trendType.value === 'electricity' 
    ? dailyTrend.value.map(d => d.electricity)
    : dailyTrend.value.map(d => d.water)
  const unit = trendType.value === 'electricity' ? 'kWh' : 'm³'
  
  return {
    grid: { top: 40, right: 20, bottom: 30, left: 50 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(26, 35, 50, 0.95)',
      borderColor: '#2A3A4D',
      textStyle: { color: '#fff' },
      formatter: (params) => {
        const { name, value } = params[0]
        return `${name}<br/>${unit}：<b>${value.toFixed(1)}</b>`
      }
    },
    xAxis: {
      type: 'category',
      data: dailyTrend.value.map(d => d.date.slice(5)),
      axisLine: { lineStyle: { color: '#2A3A4D' } },
      axisLabel: { color: '#8B9BB4' }
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      splitLine: { lineStyle: { color: '#2A3A4D', type: 'dashed' } },
      axisLabel: { color: '#8B9BB4' }
    },
    series: [{
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: { 
        color: trendType.value === 'electricity' ? '#00D4FF' : '#00FF88',
        width: 3
      },
      itemStyle: { color: trendType.value === 'electricity' ? '#00D4FF' : '#00FF88' },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: trendType.value === 'electricity' ? 'rgba(0, 212, 255, 0.3)' : 'rgba(0, 255, 136, 0.3)' },
            { offset: 1, color: 'transparent' }
          ]
        }
      },
      data: data
    }]
  }
})

// 今日用电分布图表配置
const hourlyChartOption = computed(() => ({
  grid: { top: 30, right: 20, bottom: 30, left: 50 },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(26, 35, 50, 0.95)',
    borderColor: '#2A3A4D',
    textStyle: { color: '#fff' }
  },
  xAxis: {
    type: 'category',
    data: hourlyData.value.map(d => d.hour),
    axisLine: { lineStyle: { color: '#2A3A4D' } },
    axisLabel: { color: '#8B9BB4', interval: 3 }
  },
  yAxis: {
    type: 'value',
    axisLine: { show: false },
    splitLine: { lineStyle: { color: '#2A3A4D', type: 'dashed' } },
    axisLabel: { color: '#8B9BB4' }
  },
  series: [{
    type: 'bar',
    barWidth: '60%',
    itemStyle: {
      color: {
        type: 'linear',
        x: 0, y: 0, x2: 0, y2: 1,
        colorStops: [
          { offset: 0, color: '#00D4FF' },
          { offset: 1, color: 'rgba(0, 212, 255, 0.3)' }
        ]
      },
      borderRadius: [4, 4, 0, 0]
    },
    data: hourlyData.value.map(d => d.electricity)
  }]
}))

// 楼栋排行图表配置
const rankingChartOption = computed(() => ({
  grid: { top: 20, right: 80, bottom: 30, left: 80 },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(26, 35, 50, 0.95)',
    borderColor: '#2A3A4D',
    textStyle: { color: '#fff' },
    axisPointer: { type: 'shadow' }
  },
  xAxis: {
    type: 'value',
    axisLine: { show: false },
    splitLine: { lineStyle: { color: '#2A3A4D', type: 'dashed' } },
    axisLabel: { color: '#8B9BB4' }
  },
  yAxis: {
    type: 'category',
    data: rankingData.value.map(d => d.name).reverse(),
    axisLine: { show: false },
    axisLabel: {
      color: '#8B9BB4',
      width: 70,
      overflow: 'break',
      interval: 0
    }
  },
  series: [{
    type: 'bar',
    barWidth: '50%',
    itemStyle: {
      color: (params) => {
        const colors = ['#00D4FF', '#00C4EE', '#00B4DD', '#00A4CC', '#0094BB']
        return colors[params.dataIndex] || '#00D4FF'
      },
      borderRadius: [0, 4, 4, 0]
    },
    data: rankingData.value.map(d => d.current).reverse()
  }]
}))

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.home-view {
  max-width: 1600px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: var(--spacing-xl);
}

.page-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

.page-subtitle {
  font-size: 14px;
  color: var(--color-text-secondary);
  letter-spacing: 2px;
}

.data-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--spacing-lg);
  margin-bottom: var(--spacing-xl);
}

.charts-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--spacing-lg);
}

.chart-card {
  background: var(--color-bg-secondary);
  border-radius: var(--radius-md);
  padding: var(--spacing-lg);
  border: 1px solid var(--color-border);
}

.chart-card.main-chart {
  grid-column: 1 / -1;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-md);
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.chart-tabs {
  display: flex;
  gap: var(--spacing-sm);
  background: var(--color-bg-tertiary);
  padding: 4px;
  border-radius: var(--radius-sm);
}

.chart-tabs button {
  padding: 6px 14px;
  font-size: 13px;
  color: var(--color-text-secondary);
  border-radius: 4px;
  transition: all var(--transition-fast);
}

.chart-tabs button:hover {
  color: var(--color-text-primary);
}

.chart-tabs button.active {
  background: var(--color-primary);
  color: var(--color-bg-primary);
}

@media (max-width: 1200px) {
  .data-cards {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .charts-grid {
    grid-template-columns: 1fr;
  }
  
  .chart-card.main-chart {
    grid-column: 1;
  }
}

/* 数据卡片骨架屏 — 尺寸必须与真实 DataCard 完全一致，防止 CLS */
.data-card-skeleton {
  background: var(--color-bg-secondary);
  border-radius: var(--radius-md);
  padding: var(--spacing-lg);
  border: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  /* 固定高度防止布局偏移 */
  min-height: 130px;
}

.skeleton-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-md);
}

.skeleton-icon {
  width: 32px;
  height: 32px;
  background: var(--color-bg-tertiary);
  border-radius: var(--radius-sm);
  animation: skeleton-pulse 1.5s ease-in-out infinite;
  flex-shrink: 0;
}

.skeleton-title {
  width: 80px;
  height: 14px;
  background: var(--color-bg-tertiary);
  border-radius: var(--radius-sm);
  animation: skeleton-pulse 1.5s ease-in-out infinite;
}

.skeleton-value {
  width: 120px;
  height: 36px;
  background: var(--color-bg-tertiary);
  border-radius: var(--radius-sm);
  animation: skeleton-pulse 1.5s ease-in-out infinite;
  margin-bottom: 2px;
}

.skeleton-change {
  width: 100px;
  height: 18px;
  background: var(--color-bg-tertiary);
  border-radius: var(--radius-sm);
  animation: skeleton-pulse 1.5s ease-in-out infinite;
}

@keyframes skeleton-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

@media (max-width: 768px) {
  .data-cards {
    grid-template-columns: 1fr;
  }
}
</style>
