<template>
  <div class="chart-container" ref="chartRef"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
// 按需引入 ECharts（相比全量导入减少约 70-80% 体积）
import * as echarts from 'echarts/core'
import { LineChart, BarChart, PieChart } from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  ToolboxComponent,
  DataZoomComponent
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  LineChart,
  BarChart,
  PieChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  ToolboxComponent,
  DataZoomComponent,
  CanvasRenderer
])

const props = defineProps({
  option: { type: Object, required: true },
  height: { type: String, default: '300px' }
})

const chartRef = ref(null)
let chart = null

const initChart = () => {
  if (!chartRef.value) return
  
  chart = echarts.init(chartRef.value)
  chart.setOption(props.option)
  
  window.addEventListener('resize', handleResize)
}

const handleResize = () => {
  chart?.resize()
}

onMounted(() => {
  initChart()
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
})

// 浅层监听 option 引用变化即可，避免 deep watch 递归遍历大对象造成性能开销
// 调用方通过生成新的 option 对象引用触发更新
watch(() => props.option, (newOption) => {
  if (chart) {
    chart.setOption(newOption, { notMerge: true })
  }
})
</script>

<style scoped>
.chart-container {
  width: 100%;
  height: v-bind(height);
  min-height: 200px;
}
</style>
