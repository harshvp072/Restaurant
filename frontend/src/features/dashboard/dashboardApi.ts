import { api, extractData } from '@/lib/api'

export interface DashboardMetrics {
  todayRevenue: number
  totalOrders: number
  avgOrderValue: number
  grossProfit: number
  netProfit: number
  foodCostPct: number
  totalExpenses: number
  pendingOrders: number
  lowStockCount: number
  employeesPresent: number
  revenueChange: number
  ordersChange: number
}

export interface RevenuePoint { date: string; revenue: number; expenses: number }
export interface CategorySales { category: string; sales: number; count: number }
export interface TopItem { name: string; quantity: number; revenue: number }
export interface RecentOrder {
  id: string; orderNumber: string; customerName: string; total: number; status: string; createdAt: string
}
export interface LowStockAlert {
  id: string; name: string; currentStock: number; minStockLevel: number; unit: string
}

export type DateFilter = 'TODAY' | 'YESTERDAY' | 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'THIS_MONTH' | 'CUSTOM'

export const dashboardApi = {
  getMetrics: (branchId: string, filter: DateFilter, startDate?: string, endDate?: string) =>
    api.get<{ data: DashboardMetrics }>(`/branches/${branchId}/dashboard/metrics`, {
      params: { filter, startDate, endDate },
    }).then(extractData),

  getRevenueChart: (branchId: string, filter: DateFilter) =>
    api.get<{ data: RevenuePoint[] }>(`/branches/${branchId}/dashboard/revenue-chart`, {
      params: { filter },
    }).then(extractData),

  getCategorySales: (branchId: string, filter: DateFilter) =>
    api.get<{ data: CategorySales[] }>(`/branches/${branchId}/dashboard/category-sales`, {
      params: { filter },
    }).then(extractData),

  getTopItems: (branchId: string, filter: DateFilter) =>
    api.get<{ data: TopItem[] }>(`/branches/${branchId}/dashboard/top-items`, {
      params: { filter },
    }).then(extractData),

  getRecentOrders: (branchId: string) =>
    api.get<{ data: RecentOrder[] }>(`/branches/${branchId}/dashboard/recent-orders`).then(extractData),

  getLowStock: (branchId: string) =>
    api.get<{ data: LowStockAlert[] }>(`/branches/${branchId}/ingredients/low-stock`).then(extractData),
}
