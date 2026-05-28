<template>
  <div class="analysis-view">
    <div class="page-header">
      <div class="header-left">
        <h2 class="page-title">能耗分析</h2>
        <span class="page-subtitle">Energy Analysis</span>
      </div>
      <div class="time-selector">
        <button 
          v-for="item in timeOptions" 
          :key="item.value"
          :class="{ active: timeRange === item.value }"
          @click="timeRange = item.value"
        >
          {{ item.label }}
        </button>
      </div>
    </div>
    
    <!-- 对比卡片 -->
    <div class="comparison-cards">
      <div class="compare-card">
        <div class="compare-header">
          <span class="compare-label">{{ timeRangeLabel }}用电总量</span>
          <span class="compare-badge electricity">电力</span>
        </div>
        <div class="compare-value">
          <span class="value mono-number">{{ totalElectricity.toFixed(0) }}</span>
          <span class="unit">kWh</span>
        </div>
        <div class="compare-trend">
          <span class="trend-icon up">↑</span>
          <span class="trend-value">+5.2%</span>
          <span class="trend-text">较上期</span>
        </div>
      </div>
      
      <div class="compare-card">
        <div class="compare-header">
          <span class="compare-label">{{ timeRangeLabel }}用水总量</span>
          <span class="compare-badge water">水务</span>
        </div>
        <div class="compare-value">
          <span class="value mono-number">{{ totalWater.toFixed(0) }}</span>
          <span class="unit">m³</span>
        </div>
        <div class="compare-trend">
          <span class="trend-icon down">↓</span>
          <span class="trend-value">-2.1%</span>
          <span class="trend-text">较上期</span>
        </div>
      </div>
    </div>
    
    <!-- 图表区域 -->
    <div class="charts-grid">
      <div class="chart-card large">
        <div class="chart-header">
          <h3 class="chart-title">能耗趋势对比</h3>
          <div class="legend">
            <span class="legend-item">
              <span class="dot electric"></span>用电量
            </span>
            <span class="legend-item">
              <span class="dot water"></span>用水量
            </span>
          </div>
        </div>
        <LineChart :option="trendChartOption" height="350px" />
      </div>
      
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">各楼栋{{ energyType === 'electricity' ? '用电' : '用水' }}占比</h3>
          <div class="energy-toggle">
            <button 
              v-for="item in energyTypeOptions" 
              :key="item.value"
              :class="{ active: energyType === item.value }"
              @click="energyType = item.value"
            >
              {{ item.label }}
            </button>
          </div>
        </div>
        <LineChart :option="pieChartOption" height="300px" />
      </div>
      
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">{{ energyType === 'electricity' ? '用电' : '用水' }}峰值时段分布</h3>
          <div class="energy-toggle">
            <button 
              v-for="item in energyTypeOptions" 
              :key="item.value"
              :class="{ active: energyType === item.value }"
              @click="energyType = item.value"
            >
              {{ item.label }}
            </button>
          </div>
        </div>
        <LineChart :option="peakChartOption" height="300px" />
      </div>
      
      <div class="chart-card full">
        <div class="chart-header">
          <h3 class="chart-title">各教学楼月度{{ energyType === 'electricity' ? '用电' : '用水' }}明细</h3>
          <div class="energy-toggle">
            <button 
              v-for="item in energyTypeOptions" 
              :key="item.value"
              :class="{ active: energyType === item.value }"
              @click="energyType = item.value"
            >
              {{ item.label }}
            </button>
          </div>
        </div>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>教学楼</th>
                <th>本月{{ energyType === 'electricity' ? '用电' : '用水' }}({{ energyType === 'electricity' ? 'kWh' : 'm³' }})</th>
                <th>上月{{ energyType === 'electricity' ? '用电' : '用水' }}({{ energyType === 'electricity' ? 'kWh' : 'm³' }})</th>
                <th>环比变化</th>
                <th>占比</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in buildingData" :key="item.name">
                <td>{{ item.name }}</td>
                <td class="mono-number">{{ item.current.toFixed(1) }}</td>
                <td class="mono-number">{{ item.previous.toFixed(1) }}</td>
                <td :class="item.change >= 0 ? 'positive' : 'negative'">
                  <span class="change-tag">{{ item.change >= 0 ? '+' : '' }}{{ item.change.toFixed(1) }}%</span>
                </td>
                <td>
                  <div class="progress-cell">
                    <div class="progress-bar">
                      <div class="progress-fill" :style="{ width: item.percent + '%' }"></div>
                    </div>
                    <span class="progress-text">{{ item.percent.toFixed(1) }}%</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { apiService } from '@/api'
import LineChart from '@/components/charts/LineChart.vue'

const timeRange = ref('month')
const timeOptions = [
  { label: '日报', value: 'day' },
  { label: '周报', value: 'week' },
  { label: '月报', value: 'month' },
  { label: '年报', value: 'year' }
]

const energyType = ref('electricity')
const energyTypeOptions = [
  { label: '用电', value: 'electricity' },
  { label: '用水', value: 'water' }
]

const trendData = ref([])
const rankingData = ref([])
const monthlyBuildingData = ref([])

// 计算数据
const totalElectricity = computed(() => 
  trendData.value.reduce((sum, d) => sum + d.electricity, 0)
)

const totalWater = computed(() => 
  trendData.value.reduce((sum, d) => sum + d.water, 0)
)

const timeRangeLabel = computed(() => {
  const labels = {
    day: '今日',
    week: '本周',
    month: '本月',
    year: '本年'
  }
  return labels[timeRange.value] || '本月'
})

const electricityTotal = computed(() => 
  monthlyBuildingData.value.reduce((sum, d) => sum + d.current, 0)
)

const waterTotal = computed(() => 
  monthlyBuildingData.value.reduce((sum, d) => sum + d.water, 0)
)

const currentTotal = computed(() => 
  energyType.value === 'electricity' ? electricityTotal.value : waterTotal.value
)

const buildingData = computed(() => 
  monthlyBuildingData.value.map(b => ({
    name: b.name,
    current: energyType.value === 'electricity' ? b.current : b.water,
    previous: energyType.value === 'electricity' ? b.previous : b.waterPrevious,
    change: energyType.value === 'electricity' ? b.change : b.waterChange,
    percent: currentTotal.value > 0 ? ((energyType.value === 'electricity' ? b.current : b.water) / currentTotal.value) * 100 : 0
  }))
)

// 获取数据
const loadData = async () => {
  try {
    let trendRes
    switch (timeRange.value) {
      case 'day':
        trendRes = await apiService.getHourlyData()
        break
      case 'week':
        trendRes = await apiService.getDailyTrend(7)
        break
      case 'month':
        trendRes = await apiService.getDailyTrend(30)
        break
      case 'year':
        trendRes = await apiService.getMonthlyTrend(12)
        break
      default:
        trendRes = await apiService.getMonthlyTrend(12)
    }
    
    const [rankingRes, buildingRes] = await Promise.all([
      apiService.getBuildingComparison(),
      apiService.getMonthlyBuildingData()
    ])
    
    trendData.value = trendRes.data
    rankingData.value = rankingRes.data
    monthlyBuildingData.value = buildingRes.data
  } catch (error) {
    console.error('加载数据失败:', error)
  }
}

// 监听时间范围变化
watch(timeRange, () => {
  loadData()
})

// 获取X轴数据
const getXAxisData = () => {
  switch (timeRange.value) {
    case 'day':
      return trendData.value.map(d => d.hour)
    case 'week':
    case 'month':
      return trendData.value.map(d => d.date)
    case 'year':
      return trendData.value.map(d => d.month)
    default:
      return trendData.value.map(d => d.month)
  }
}

// 趋势图表配置
const trendChartOption = computed(() => ({
  grid: { top: 50, right: 40, bottom: 30, left: 60 },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(26, 35, 50, 0.95)',
    borderColor: '#2A3A4D',
    textStyle: { color: '#fff' }
  },
  legend: {
    show: false
  },
  xAxis: {
    type: 'category',
    data: getXAxisData(),
    axisLine: { lineStyle: { color: '#2A3A4D' } },
    axisLabel: { 
      color: '#8B9BB4',
      interval: timeRange.value === 'day' ? 2 : 0,
      rotate: timeRange.value === 'month' ? 45 : 0
    }
  },
  yAxis: [
    {
      type: 'value',
      name: 'kWh',
      axisLine: { show: false },
      splitLine: { lineStyle: { color: '#2A3A4D', type: 'dashed' } },
      axisLabel: { color: '#8B9BB4' }
    },
    {
      type: 'value',
      name: 'm³',
      axisLine: { show: false },
      splitLine: { show: false },
      axisLabel: { color: '#8B9BB4' }
    }
  ],
  series: [
    {
      name: '用电量',
      type: 'line',
      smooth: true,
      yAxisIndex: 0,
      lineStyle: { color: '#00D4FF', width: 3 },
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
      data: trendData.value.map(d => d.electricity)
    },
    {
      name: '用水量',
      type: 'line',
      smooth: true,
      yAxisIndex: 1,
      lineStyle: { color: '#00FF88', width: 3 },
      itemStyle: { color: '#00FF88' },
      data: trendData.value.map(d => d.water)
    }
  ]
}))

// 饼图配置
const pieChartOption = computed(() => ({
  tooltip: {
    trigger: 'item',
    backgroundColor: 'rgba(26, 35, 50, 0.95)',
    borderColor: '#2A3A4D',
    textStyle: { color: '#fff' },
    formatter: energyType.value === 'electricity' 
      ? '{b}: {c} kWh ({d}%)' 
      : '{b}: {c} m³ ({d}%)'
  },
  legend: {
    orient: 'vertical',
    right: 10,
    top: 'center',
    textStyle: { color: '#8B9BB4' }
  },
  color: ['#00D4FF', '#00FF88', '#FFB800', '#FF6B6B', '#9B59B6', '#FF6B9D'],
  series: [{
    type: 'pie',
    radius: ['40%', '70%'],
    center: ['35%', '50%'],
    avoidLabelOverlap: false,
    label: { show: false },
    emphasis: {
      label: { show: false }
    },
    data: rankingData.value.map(b => ({ 
      name: b.name, 
      value: energyType.value === 'electricity' ? b.current : b.water 
    }))
  }]
}))

// 峰值时段配置
const peakChartOption = computed(() => {
  // 根据时间范围获取X轴标签和数据
  let xAxisData = []
  let dataField = energyType.value === 'electricity' ? 'electricity' : 'water'
  const unit = energyType.value === 'electricity' ? 'kWh' : 'm³'
  
  switch (timeRange.value) {
    case 'day':
      // 日报：24小时
      xAxisData = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)
      break
    case 'week':
      // 周报：7天
      xAxisData = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
      break
    case 'month':
      // 月报：30天（简化显示）
      xAxisData = Array.from({ length: 30 }, (_, i) => `${i + 1}日`)
      break
    case 'year':
      // 年报：12个月
      xAxisData = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
      break
    default:
      xAxisData = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)
  }
  
  // 根据时间范围和能源类型生成数据
  const generateData = () => {
    const baseData = trendData.value.map(d => d[dataField])
    
    switch (timeRange.value) {
      case 'day':
        return baseData.length >= 24 ? baseData.slice(0, 24) : 
          Array.from({ length: 24 }, (_, i) => {
            if (energyType.value === 'electricity') {
              if (i >= 10 && i <= 12) return 110 + Math.random() * 30
              if (i >= 7 && i <= 9) return 80 + Math.random() * 25
              if (i >= 14 && i <= 17) return 90 + Math.random() * 25
              if (i >= 18 && i <= 21) return 60 + Math.random() * 20
              return 20 + Math.random() * 25
            } else {
              if (i >= 7 && i <= 9) return 35 + Math.random() * 15
              if (i >= 11 && i <= 13) return 30 + Math.random() * 10
              if (i >= 17 && i <= 19) return 28 + Math.random() * 12
              return 8 + Math.random() * 10
            }
          })
      case 'week':
        return baseData.length >= 7 ? baseData.slice(0, 7) :
          Array.from({ length: 7 }, (_, i) => {
            const weekend = i >= 5
            if (energyType.value === 'electricity') {
              return weekend 
                ? 3500 + Math.random() * 1000 
                : 4500 + Math.random() * 1200
            } else {
              return weekend 
                ? 800 + Math.random() * 200 
                : 1100 + Math.random() * 300
            }
          })
      case 'month':
        return baseData.length >= 30 ? baseData.slice(0, 30) :
          Array.from({ length: 30 }, (_, i) => {
            if (energyType.value === 'electricity') {
              return 4000 + Math.random() * 1500
            } else {
              return 1000 + Math.random() * 350
            }
          })
      case 'year':
        return baseData.length >= 12 ? baseData.slice(0, 12) :
          Array.from({ length: 12 }, (_, i) => {
            const summer = i >= 5 && i <= 7
            const winter = i === 0 || i === 1 || i === 10 || i === 11
            if (energyType.value === 'electricity') {
              if (summer) return 110000 + Math.random() * 15000
              if (winter) return 90000 + Math.random() * 10000
              return 85000 + Math.random() * 8000
            } else {
              if (summer) return 26000 + Math.random() * 3000
              if (winter) return 20000 + Math.random() * 2000
              return 22000 + Math.random() * 2500
            }
          })
      default:
        return baseData
    }
  }
  
  const chartData = generateData()
  
  // 判断峰值位置
  const isPeak = (index) => {
    switch (timeRange.value) {
      case 'day':
        if (energyType.value === 'electricity') {
          return index >= 10 && index <= 12
        } else {
          return index >= 7 && index <= 9
        }
      case 'week':
        return index >= 0 && index <= 4 // 工作日
      case 'month':
        return index >= 10 && index <= 20 // 月中
      case 'year':
        if (energyType.value === 'electricity') {
          return index >= 5 && index <= 7 // 夏季
        } else {
          return index >= 5 && index <= 7 // 夏季
        }
      default:
        return false
    }
  }
  
  const isSubPeak = (index) => {
    switch (timeRange.value) {
      case 'day':
        if (energyType.value === 'electricity') {
          return (index >= 7 && index <= 9) || (index >= 14 && index <= 17)
        } else {
          return (index >= 11 && index <= 13) || (index >= 17 && index <= 19)
        }
      case 'week':
        return index === 4 // 周五
      case 'month':
        return index >= 0 && index <= 5 // 月初
      case 'year':
        return (index === 0 || index === 1 || index === 10 || index === 11) // 冬季
      default:
        return false
    }
  }
  
  return {
    grid: { top: 20, right: 20, bottom: 30, left: 40 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(26, 35, 50, 0.95)',
      borderColor: '#2A3A4D',
      textStyle: { color: '#fff' },
      formatter: (params) => {
        const label = params[0].name
        const value = params[0].value
        return `${label}<br/>${unit}: ${value.toLocaleString()}`
      }
    },
    xAxis: {
      type: 'category',
      data: xAxisData,
      axisLine: { lineStyle: { color: '#2A3A4D' } },
      axisLabel: { 
        color: '#8B9BB4', 
        interval: timeRange.value === 'month' ? 4 : (timeRange.value === 'day' ? 3 : 0),
        rotate: timeRange.value === 'month' ? 45 : 0
      }
    },
    yAxis: {
      type: 'value',
      name: unit,
      nameTextStyle: { color: '#8B9BB4' },
      axisLine: { show: false },
      splitLine: { lineStyle: { color: '#2A3A4D', type: 'dashed' } },
      axisLabel: { color: '#8B9BB4' }
    },
    series: [{
      type: 'bar',
      barWidth: timeRange.value === 'month' ? '60%' : '80%',
      itemStyle: {
        color: (params) => {
          const index = params.dataIndex
          if (isPeak(index)) return '#FF6B6B'
          if (isSubPeak(index)) return '#FFB800'
          return energyType.value === 'electricity' ? '#00D4FF' : '#00FF88'
        },
        borderRadius: [4, 4, 0, 0]
      },
      data: chartData
    }]
  }
})

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.analysis-view {
  max-width: 1600px;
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
  flex-direction: column;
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

.time-selector {
  display: flex;
  gap: 4px;
  background: var(--color-bg-secondary);
  padding: 4px;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
}

.time-selector button {
  padding: 10px 20px;
  font-size: 14px;
  color: var(--color-text-secondary);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

.time-selector button:hover {
  color: var(--color-text-primary);
  background: var(--color-bg-tertiary);
}

.time-selector button.active {
  background: var(--color-primary);
  color: var(--color-bg-primary);
}

.comparison-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--spacing-lg);
  margin-bottom: var(--spacing-xl);
}

.compare-card {
  background: var(--color-bg-secondary);
  border-radius: var(--radius-md);
  padding: var(--spacing-xl);
  border: 1px solid var(--color-border);
}

.compare-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-md);
}

.compare-label {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.compare-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.compare-badge.electricity {
  background: rgba(0, 212, 255, 0.1);
  color: #00D4FF;
}

.compare-badge.water {
  background: rgba(0, 255, 136, 0.1);
  color: #00FF88;
}

.compare-badge.area {
  background: rgba(255, 184, 0, 0.1);
  color: #FFB800;
}

.compare-value {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-bottom: var(--spacing-sm);
}

.compare-value .value {
  font-size: 40px;
  font-weight: 700;
  color: var(--color-text-primary);
}

.compare-value .unit {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.compare-trend {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: 13px;
}

.trend-icon {
  font-weight: 600;
}

.trend-icon.up { color: var(--color-accent); }
.trend-icon.down { color: var(--color-secondary); }
.trend-icon.neutral { color: var(--color-text-secondary); }

.trend-value {
  color: var(--color-text-primary);
  font-weight: 500;
}

.trend-text {
  color: var(--color-text-secondary);
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--spacing-lg);
}

.chart-card {
  background: var(--color-bg-secondary);
  border-radius: var(--radius-md);
  padding: var(--spacing-lg);
  border: 1px solid var(--color-border);
}

.chart-card.large {
  grid-column: 1 / -1;
}

.chart-card.full {
  grid-column: 1 / -1;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-md);
}

.energy-toggle {
  display: flex;
  gap: 2px;
  background: var(--color-bg-tertiary);
  padding: 2px;
  border-radius: var(--radius-sm);
}

.energy-toggle button {
  padding: 6px 12px;
  font-size: 12px;
  color: var(--color-text-secondary);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

.energy-toggle button:hover {
  color: var(--color-text-primary);
  background: var(--color-bg-secondary);
}

.energy-toggle button.active {
  background: var(--color-primary);
  color: var(--color-bg-primary);
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.legend {
  display: flex;
  gap: var(--spacing-lg);
}

.legend-item {
  display: flex;
  align-items: center;
  gap: calc(var(--spacing-xs) + 3px);
  font-size: 13px;
  color: var(--color-text-secondary);
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid;
  position: relative;
}

.dot::before,
.dot::after {
  content: '';
  position: absolute;
  top: 50%;
  width: 8px;
  height: 2px;
  background: currentColor;
  transform: translateY(-50%);
}

.dot::before {
  right: 100%;
}

.dot::after {
  left: 100%;
}

.dot.electric { 
  border-color: #00D4FF; 
  color: #00D4FF;
}
.dot.water { 
  border-color: #00FF88; 
  color: #00FF88;
}

.table-container {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th,
.data-table td {
  padding: var(--spacing-md);
  text-align: left;
  border-bottom: 1px solid var(--color-border);
}

.data-table th {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
  background: var(--color-bg-tertiary);
}

.data-table td {
  font-size: 14px;
  color: var(--color-text-primary);
}

.data-table .positive { color: var(--color-accent); }
.data-table .negative { color: var(--color-secondary); }

.change-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.positive .change-tag {
  background: rgba(255, 107, 107, 0.1);
}

.negative .change-tag {
  background: rgba(0, 255, 136, 0.1);
}

.progress-cell {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.progress-bar {
  width: 100px;
  height: 6px;
  background: var(--color-bg-tertiary);
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--color-primary), var(--color-secondary));
  border-radius: 3px;
}

.progress-text {
  font-size: 12px;
  color: var(--color-text-secondary);
  min-width: 45px;
}

@media (max-width: 1200px) {
  .comparison-cards {
    grid-template-columns: 1fr;
  }
  
  .charts-grid {
    grid-template-columns: 1fr;
  }
  
  .chart-card.large {
    grid-column: 1;
  }
}
</style>
