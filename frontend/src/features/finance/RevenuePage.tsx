import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp, IndianRupee, ShoppingBag, BarChart2 } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MetricCard } from '@/components/shared/MetricCard'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { formatCurrency, formatDate } from '@/lib/utils'

type Period = 'TODAY' | 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'THIS_MONTH' | 'THIS_YEAR'
interface RecentOrder { id: string; orderNumber: string; customerName?: string; totalAmount: number; status: string; createdAt: string }
interface RevenuePoint { date: string; revenue: number }

export default function RevenuePage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const [period, setPeriod] = useState<Period>('THIS_MONTH')

  const { data: metrics, isLoading } = useQuery<any>({ queryKey: ['dashboard-metrics', branchId, period], queryFn: () => api.get<{ data: any }>('/branches/' + branchId + '/dashboard/metrics?filter=' + period).then(extractData), enabled: !!branchId })
  const { data: chartData = [] } = useQuery<RevenuePoint[]>({ queryKey: ['revenue-chart', branchId, period], queryFn: () => api.get<{ data: RevenuePoint[] }>('/branches/' + branchId + '/dashboard/revenue-chart?filter=' + period).then(extractData), enabled: !!branchId })
  const { data: recentOrders = [] } = useQuery<RecentOrder[]>({ queryKey: ['recent-orders', branchId], queryFn: () => api.get<{ data: RecentOrder[] }>('/branches/' + branchId + '/dashboard/recent-orders').then(extractData), enabled: !!branchId })

  const PERIODS: { label: string; value: Period }[] = [{ label: 'Today', value: 'TODAY' }, { label: '7 Days', value: 'LAST_7_DAYS' }, { label: '30 Days', value: 'LAST_30_DAYS' }, { label: 'This Month', value: 'THIS_MONTH' }, { label: 'This Year', value: 'THIS_YEAR' }]

  const orderColumns: Column<RecentOrder>[] = [
    { key: 'orderNumber', header: 'Order #', cell: r => <span className='font-mono font-semibold'>#{r.orderNumber}</span> },
    { key: 'createdAt', header: 'Date & Time', cell: r => formatDate(r.createdAt, 'dd MMM, hh:mm a') },
    { key: 'customerName', header: 'Customer', cell: r => r.customerName || 'Walk-in' },
    { key: 'totalAmount', header: 'Amount', cell: r => <span className='font-bold text-primary'>{formatCurrency(r.totalAmount)}</span> },
    { key: 'status', header: 'Status', cell: r => <span className='text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full'>{r.status}</span> },
  ]

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div><h1 className='text-2xl font-bold'>Revenue</h1><p className='text-sm text-muted-foreground'>Track your restaurant's sales performance</p></div>
        <div className='flex gap-1'>{PERIODS.map(p => <Button key={p.value} size='sm' variant={period === p.value ? 'default' : 'outline'} className='h-8 text-xs' onClick={() => setPeriod(p.value)}>{p.label}</Button>)}</div>
      </div>
      <div className='grid gap-4 md:grid-cols-4'>
        <MetricCard title='Total Revenue' value={metrics ? formatCurrency(metrics.todayRevenue) : '-'} icon={IndianRupee} iconBg='bg-green-100' iconColor='text-green-700' change={metrics?.revenueChange} loading={isLoading} />
        <MetricCard title='Total Orders' value={metrics?.totalOrders ?? '-'} icon={ShoppingBag} iconBg='bg-blue-100' iconColor='text-blue-700' loading={isLoading} />
        <MetricCard title='Avg. Order Value' value={metrics ? formatCurrency(metrics.avgOrderValue) : '-'} icon={BarChart2} iconBg='bg-purple-100' iconColor='text-purple-700' loading={isLoading} />
        <MetricCard title='Gross Profit' value={metrics ? formatCurrency(metrics.grossProfit) : '-'} icon={TrendingUp} iconBg='bg-orange-100' iconColor='text-orange-700' loading={isLoading} />
      </div>
      <Card>
        <CardHeader><CardTitle>Revenue Trend</CardTitle><CardDescription>Daily revenue for the selected period</CardDescription></CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className='flex items-center justify-center h-48 text-muted-foreground'>No revenue data for this period</div>
          ) : (
            <ResponsiveContainer width='100%' height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray='3 3' stroke='hsl(var(--border))' />
                <XAxis dataKey='date' tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={v => 'Rs' + (v/1000).toFixed(0) + 'k'} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} formatter={(v: number) => [formatCurrency(v), 'Revenue']} />
                <Bar dataKey='revenue' fill='#16a34a' radius={[4,4,0,0]} name='Revenue' />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Recent Orders</CardTitle></CardHeader>
        <CardContent className='p-0'><DataTable columns={orderColumns} data={recentOrders.slice(0,10)} loading={isLoading} emptyMessage='No orders yet' /></CardContent>
      </Card>
    </div>
  )
}
