import axios from 'axios'

// 判断是否在 GitHub Pages 生产环境（没有 json-server 后端）
// 开发环境用 json-server (localhost:3002)，生产环境用静态 JSON 文件
// 注意：import.meta.env.PROD 在 vite dev 时也可能为 true，所以用 DEV 来判断更准确
const isProduction = !import.meta.env.DEV

// 本地开发：使用 json-server 的 API
const api = axios.create({
    baseURL: isProduction ? '' : 'http://localhost:3002',
    timeout: 10000
})

// 生产环境：从静态 JSON 文件读取数据（GitHub Pages 不支持后端）
// 使用 import.meta.env.BASE_URL 适配 GitHub Pages 的子路径
const BASE = import.meta.env.BASE_URL || '/'

// 缓存已加载的数据，避免重复 fetch
let dbCache = null
async function getStaticData(key) {
    if (!dbCache) {
        const resp = await fetch(`${BASE}db.json`)
        dbCache = await resp.json()
    }
    return dbCache[key]
}

// 通用包装函数：开发环境走 axios，生产环境走静态 JSON
async function getData(endpoint, transform = (d) => d) {
    if (isProduction) {
        const data = await getStaticData(endpoint)
        return { data: transform(data) }
    }
    const response = await api.get(`/${endpoint}`)
    return { data: transform(response.data) }
}

export const apiService = {
    async getBuildings() {
        return getData('buildings')
    },

    async getTodayData() {
        return getData('todayData', (data) => data[0])
    },

    async getDailyTrend(days = 7) {
        return getData('dailyTrend')
    },

    async getMonthlyTrend(months = 12) {
        return getData('monthlyTrend')
    },

    async getHourlyData() {
        return getData('hourlyData')
    },

    async getBuildingComparison() {
        return getData('monthlyBuildingData')
    },

    async getSuggestions() {
        return getData('suggestions')
    },

    async getMonthlyBuildingData() {
        return getData('monthlyBuildingData')
    },

    async getBuildingDetail(id) {
        if (isProduction) {
            const [buildings, details] = await Promise.all([
                getStaticData('buildings'),
                getStaticData('buildingDetails')
            ])
            const building = buildings.find(b => b.id === Number(id))
            const detail = details.find(d => d.buildingId === Number(id))
            if (building && detail) {
                return { data: { ...building, ...detail } }
            }
            return Promise.reject(new Error('Building not found'))
        }
        const [buildingRes, detailRes] = await Promise.all([
            api.get(`/buildings/${id}`),
            api.get(`/buildingDetails?buildingId=${id}`)
        ])
        if (buildingRes.data && detailRes.data.length > 0) {
            return {
                data: {
                    ...buildingRes.data,
                    ...detailRes.data[0]
                }
            }
        }
        return Promise.reject(new Error('Building not found'))
    }
}

export default api