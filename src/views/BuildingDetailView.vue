<template>
  <div class="building-detail-view" v-if="building">
    <div class="page-header">
      <div class="header-left">
        <button class="back-btn" @click="$router.back()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          返回
        </button>
        <div class="title-group">
          <h2 class="page-title">{{ building.name }}</h2>
          <span class="building-meta">{{ building.floors }}层</span>
        </div>
      </div>
      <div class="status-badge" :class="building.status">
        {{ building.status === 'online' ? '在线运行中' : '离线' }}
      </div>
    </div>
    
    <!-- 关键指标 -->
    <div class="key-metrics">
      <div class="metric-card">
        <div class="metric-header">
          <span class="metric-icon electric">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
            </svg>
          </span>
          <span class="metric-title">今日用电</span>
        </div>
        <div class="metric-value">
          <span class="value mono-number">{{ building.todayElectricity?.toFixed(1) }}</span>
          <span class="unit">kWh</span>
        </div>
        <div class="metric-change positive">+3.2% 较昨日</div>
      </div>
      
      <div class="metric-card">
        <div class="metric-header">
          <span class="metric-icon water">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
            </svg>
          </span>
          <span class="metric-title">今日用水</span>
        </div>
        <div class="metric-value">
          <span class="value mono-number">{{ building.todayWater?.toFixed(1) }}</span>
          <span class="unit">m³</span>
        </div>
        <div class="metric-change negative">-1.5% 较昨日</div>
      </div>
      
      <div class="metric-card">
        <div class="metric-header">
          <span class="metric-icon month">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
            </svg>
          </span>
          <span class="metric-title">本月用电</span>
        </div>
        <div class="metric-value">
          <span class="value mono-number">{{ building.monthlyElectricity?.toFixed(1) }}</span>
          <span class="unit">kWh</span>
        </div>
        <div class="metric-change positive">+2.8% 较上月</div>
      </div>
      
      <div class="metric-card">
        <div class="metric-header">
          <span class="metric-icon year">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
            </svg>
          </span>
          <span class="metric-title">年度用电</span>
        </div>
        <div class="metric-value">
          <span class="value mono-number">{{ building.yearlyElectricity?.toFixed(1) }}</span>
          <span class="unit">kWh</span>
        </div>
        <div class="metric-change neutral">年度累计</div>
      </div>
    </div>
    
    <!-- 图表区域 -->
    <div class="charts-section">
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">24小时用电趋势</h3>
        </div>
        <LineChart :option="hourlyChartOption" height="280px" />
      </div>
      
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">近30天用电趋势</h3>
        </div>
        <LineChart :option="dailyChartOption" height="280px" />
      </div>
    </div>
    
    <!-- 能耗构成 -->
    <div class="composition-section">
      <div class="chart-card full">
        <div class="chart-header">
          <h3 class="chart-title">能耗构成分析</h3>
        </div>
        <div class="composition-content">
          <div class="composition-item">
            <div class="comp-header">
              <span class="comp-label">空调系统</span>
              <span class="comp-value mono-number">45%</span>
            </div>
            <div class="comp-bar">
              <div class="comp-fill" style="width: 45%; background: #00D4FF;"></div>
            </div>
          </div>
          <div class="composition-item">
            <div class="comp-header">
              <span class="comp-label">照明系统</span>
              <span class="comp-value mono-number">25%</span>
            </div>
            <div class="comp-bar">
              <div class="comp-fill" style="width: 25%; background: #00FF88;"></div>
            </div>
          </div>
          <div class="composition-item">
            <div class="comp-header">
              <span class="comp-label">办公设备</span>
              <span class="comp-value mono-number">18%</span>
            </div>
            <div class="comp-bar">
              <div class="comp-fill" style="width: 18%; background: #FFB800;"></div>
            </div>
          </div>
          <div class="composition-item">
            <div class="comp-header">
              <span class="comp-label">其他设备</span>
              <span class="comp-value mono-number">12%</span>
            </div>
            <div class="comp-bar">
              <div class="comp-fill" style="width: 12%; background: #FF6B6B;"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  
  <div v-else class="loading-state">
    <div class="loading-spinner"></div>
    <p>加载中...</p>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { apiService } from '@/api'
import LineChart from '@/components/charts/LineChart.vue'

const route = useRoute()
const building = ref(null)
const hourlyData = ref([])

const loadBuilding = async (id) => {
  try {
    const res = await apiService.getBuildingDetail(parseInt(id))
    building.value = res.data
    const hourlyRes = await apiService.getHourlyData()
    hourlyData.value = hourlyRes.data
  } catch (error) {
    console.error('加载楼栋详情失败:', error)
  }
}

watch(() => route.params.id, (newId) => {
  if (newId) loadBuilding(newId)
}, { immediate: true })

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
    type: 'line',
    smooth: true,
    symbol: 'circle',
    symbolSize: 6,
    lineStyle: { color: '#00D4FF', width: 2 },
    itemStyle: { color: '#00D4FF' },
    areaStyle: {
      color: {
        type: 'linear',
        x: 0, y: 0, x2: 0, y2: 1,
        colorStops: [
          { offset: 0, color: 'rgba(0, 212, 255, 0.3)' },
          { offset: 1, color: 'transparent' }
        ]
      }
    },
    data: hourlyData.value.map(d => d.electricity)
  }]
}))

const dailyChartOption = computed(() => {
  const data = []
  const now = new Date()
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    data.push({
      date: date.toISOString().split('T')[0],
      value: Math.round((building.value?.power * 8 + Math.random() * 100) * 10) / 10
    })
  }
  
  // 计算数据范围，缩小y轴跨度
  const values = data.map(d => d.value)
  const minValue = Math.min(...values)
  const maxValue = Math.max(...values)
  const range = maxValue - minValue
  const padding = range * 0.15 // 15%的边距
  
  return {
    grid: { top: 30, right: 20, bottom: 30, left: 50 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(26, 35, 50, 0.95)',
      borderColor: '#2A3A4D',
      textStyle: { color: '#fff' }
    },
    xAxis: {
      type: 'category',
      data: data.map(d => d.date.slice(5)),
      axisLine: { lineStyle: { color: '#2A3A4D' } },
      axisLabel: { color: '#8B9BB4', interval: 4 }
    },
    yAxis: {
      type: 'value',
      min: Math.floor(minValue - padding),
      max: Math.ceil(maxValue + padding),
      axisLine: { show: false },
      splitLine: { lineStyle: { color: '#2A3A4D', type: 'dashed' } },
      axisLabel: { color: '#8B9BB4' }
    },
    series: [{
      type: 'bar',
      barWidth: '50%',
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#00FF88' },
            { offset: 1, color: 'rgba(0, 255, 136, 0.3)' }
          ]
        },
        borderRadius: [4, 4, 0, 0]
      },
      data: data.map(d => d.value)
    }]
  }
})
</script>

<style scoped>
.building-detail-view {
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: var(--spacing-xl);
}

.header-left {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-lg);
}

.back-btn {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: 8px 16px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  font-size: 14px;
  transition: all var(--transition-fast);
}

.back-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.back-btn svg {
  width: 16px;
  height: 16px;
}

.title-group {
  display: flex;
  flex-direction: column;
}

.page-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

.building-meta {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.status-badge {
  padding: 8px 20px;
  border-radius: var(--radius-md);
  font-size: 14px;
  font-weight: 500;
}

.status-badge.online {
  background: rgba(0, 255, 136, 0.1);
  color: var(--color-secondary);
  border: 1px solid rgba(0, 255, 136, 0.3);
}

.status-badge.offline {
  background: rgba(255, 107, 107, 0.1);
  color: var(--color-accent);
  border: 1px solid rgba(255, 107, 107, 0.3);
}

.key-metrics {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--spacing-lg);
  margin-bottom: var(--spacing-xl);
}

.metric-card {
  background: var(--color-bg-secondary);
  border-radius: var(--radius-md);
  padding: var(--spacing-lg);
  border: 1px solid var(--color-border);
}

.metric-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-md);
}

.metric-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
}

.metric-icon svg {
  width: 20px;
  height: 20px;
}

.metric-icon.electric {
  background: rgba(0, 212, 255, 0.1);
  color: #00D4FF;
}

.metric-icon.water {
  background: rgba(0, 255, 136, 0.1);
  color: #00FF88;
}

.metric-icon.month {
  background: rgba(255, 184, 0, 0.1);
  color: #FFB800;
}

.metric-icon.year {
  background: rgba(255, 107, 107, 0.1);
  color: #FF6B6B;
}

.metric-title {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.metric-value {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-bottom: var(--spacing-sm);
}

.metric-value .value {
  font-size: 32px;
  font-weight: 700;
  color: var(--color-text-primary);
}

.metric-value .unit {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.metric-change {
  font-size: 13px;
}

.metric-change.positive { color: var(--color-accent); }
.metric-change.negative { color: var(--color-secondary); }
.metric-change.neutral { color: var(--color-text-secondary); }

.charts-section {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--spacing-lg);
  margin-bottom: var(--spacing-xl);
}

.chart-card {
  background: var(--color-bg-secondary);
  border-radius: var(--radius-md);
  padding: var(--spacing-lg);
  border: 1px solid var(--color-border);
}

.chart-card.full {
  grid-column: 1 / -1;
}

.chart-header {
  margin-bottom: var(--spacing-md);
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.composition-content {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--spacing-lg);
}

.composition-item {
  padding: var(--spacing-md);
  background: var(--color-bg-tertiary);
  border-radius: var(--radius-sm);
}

.comp-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: var(--spacing-sm);
}

.comp-label {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.comp-value {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.comp-bar {
  height: 8px;
  background: var(--color-bg-primary);
  border-radius: 4px;
  overflow: hidden;
}

.comp-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 1s ease-out;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 400px;
  color: var(--color-text-secondary);
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: var(--spacing-md);
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 1200px) {
  .key-metrics {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .charts-section {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .key-metrics {
    grid-template-columns: 1fr;
  }
  
  .composition-content {
    grid-template-columns: 1fr;
  }
}
</style>
