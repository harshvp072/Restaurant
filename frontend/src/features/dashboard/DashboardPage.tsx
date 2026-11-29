import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
  TrendingUp, ShoppingBag, Users, ChefHat,
  AlertTriangle, IndianRupee, Package, BarChart2
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { dashboardApi, type DateFilter } from './dashboardApi'
import { MetricCard } from '@/components/shared/MetricCard'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatDate, statusColor } from '@/lib/utils'

const DATE_FILTERS: { label: string; value: DateFilter }[] = [
  { label: 'Today', value: 'TODAY' },
  { label: 'Yesterday', value: 'YESTERDAY' },
  { label: '7 Days', value: 'LAST_7_DAYS' },
  { label: '30 Days', value: 'LAST_30_DAYS' },
  { label: 'This Month', value: 'THIS_MONTH' },
]

const PIE_COLORS = ['#16a34a', '#22c55e', '#86efac', '#f97316', '#fb923c', '#fbbf24']

export default function DashboardPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const [filter, setFilter] = useState<DateFilter>('TODAY')

  const { data: metrics, isLoading: loadingMetrics } = useQuery({
    queryKey: ['dashboard-metrics', branchId, filter],
    queryFn: () => dashboardApi.getMetrics(branchId, filter),
    enabled: !!branchId,
    refetchInterval: 60_000,
  })

  const { data: revenueChart = [] } = useQuery({
    queryKey: ['dashboard-revenue', branchId, filter],
    queryFn: () => dashboardApi.getRevenueChart(branchId, filter),
    enabled: !!branchId,
  })

  const { data: categorySales = [] } = useQuery({
    queryKey: ['dashboard-category', branchId, filter],
    queryFn: () => dashboardApi.getCategorySales(branchId, filter),
    enabled: !!branchId,
  })

  const { data: topItems = [] } = useQuery({
    queryKey: ['dashboard-top-items', branchId, filter],
    queryFn: () => dashboardApi.getTopItems(branchId, filter),
    enabled: !!branchId,
  })

  const { data: recentOrders = [] } = useQuery({
    queryKey: ['dashboard-recent', branchId],
    queryFn: () => dashboardApi.getRecentOrders(branchId),
    enabled: !!branchId,
    refetchInterval: 30_000,
  })

  const { data: lowStock = [] } = useQuery({
    queryKey: ['low-stock', branchId],
    queryFn: () => dashboardApi.getLowStock(branchId),
    enabled: !!branchId,
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back, {user?.firstName}. Here's what's happening today.
          </p>
        </div>
        <div className="flex gap-1 rounded-lg border border-border bg-card p-1">
          {DATE_FILTERS.map((f) => (
            <Button
              key={f.value}
              variant={filter === f.value ? 'default' : 'ghost'}
              size="sm"
              className="h-7 text-xs"
              onClick={() => setFilter(f.value)}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          title="Total Revenue"
          value={metrics ? formatCurrency(metrics.todayRevenue) : '—'}
          change={metrics?.revenueChange}
          icon={IndianRupee}
          iconBg="bg-green-100"
          iconColor="text-green-700"
          loading={loadingMetrics}
        />
        <MetricCard
          title="Total Orders"
          value={metrics?.totalOrders ?? '—'}
          change={metrics?.ordersChange}
          icon={ShoppingBag}
          iconBg="bg-blue-100"
          iconColor="text-blue-700"
          loading={loadingMetrics}
        />
        <MetricCard
          title="Avg. Order Value"
          value={metrics ? formatCurrency(metrics.avgOrderValue) : '—'}
          icon={BarChart2}
          iconBg="bg-purple-100"
          iconColor="text-purple-700"
          loading={loadingMetrics}
        />
        <MetricCard
          title="Gross Profit"
          value={metrics ? formatCurrency(metrics.grossProfit) : '—'}
          subtitle={metrics ? `Food cost: ${metrics.foodCostPct.toFixed(1)}%` : undefined}
          icon={TrendingUp}
          iconBg="bg-orange-100"
          iconColor="text-orange-700"
          loading={loadingMetrics}
        />
        <MetricCard
          title="Net Profit"
          value={metrics ? formatCurrency(metrics.netProfit) : '—'}
          icon={TrendingUp}
          iconBg="bg-teal-100"
          iconColor="text-teal-700"
          loading={loadingMetrics}
        />
        <MetricCard
          title="Total Expenses"
          value={metrics ? formatCurrency(metrics.totalExpenses) : '—'}
          icon={IndianRupee}
          iconBg="bg-red-100"
          iconColor="text-red-700"
          loading={loadingMetrics}
        />
        <MetricCard
          title="Pending Orders"
          value={metrics?.pendingOrders ?? '—'}
          icon={ChefHat}
          iconBg="bg-yellow-100"
          iconColor="text-yellow-700"
          loading={loadingMetrics}
        />
        <MetricCard
          title="Staff Present"
          value={metrics?.employeesPresent ?? '—'}
          icon={Users}
          iconBg="bg-indigo-100"
          iconColor="text-indigo-700"
          loading={loadingMetrics}
        />
      </div>

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Revenue chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle>Revenue vs Expenses</CardTitle>
            <CardDescription>Financial overview for the selected period</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={revenueChart} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }}
                  formatter={(v: number) => formatCurrency(v)}
                />
                <Legend />
                <Area type="monotone" dataKey="revenue" stroke="#16a34a" strokeWidth={2}
                  fill="url(#colorRev)" name="Revenue" />
                <Area type="monotone" dataKey="expenses" stroke="#f97316" strokeWidth={2}
                  fill="url(#colorExp)" name="Expenses" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Category sales pie */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Sales by Category</CardTitle>
            <CardDescription>Revenue distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={categorySales}
                  cx="50%" cy="50%"
                  innerRadius={55} outerRadius={80}
                  dataKey="sales" nameKey="category"
                  paddingAngle={3}
                >
                  {categorySales.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }}
                  formatter={(v: number) => formatCurrency(v)}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 space-y-1">
              {categorySales.slice(0, 5).map((cat, i) => (
                <div key={cat.category} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-muted-foreground">{cat.category}</span>
                  </div>
                  <span className="font-medium">{formatCurrency(cat.sales)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Top items */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Top Selling Items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {topItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sales data yet</p>
            ) : (
              topItems.slice(0, 7).map((item, i) => (
                <div key={item.name} className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-4">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.quantity} sold</p>
                  </div>
                  <span className="text-sm font-semibold text-green-600">{formatCurrency(item.revenue)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent orders */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle>Recent Orders</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No orders yet</p>
            ) : (
              recentOrders.slice(0, 6).map((order) => (
                <div key={order.id} className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">#{order.orderNumber}</p>
                    <p className="text-xs text-muted-foreground truncate">{order.customerName || 'Walk-in'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatCurrency(order.total)}</p>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${statusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Low stock alerts */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">All stock levels are healthy</p>
            ) : (
              lowStock.slice(0, 7).map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.currentStock.toFixed(2)} {item.unit} remaining
                    </p>
                  </div>
                  <Badge variant="warning" className="text-[10px] shrink-0">Low</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
