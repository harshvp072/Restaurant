import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { FileText, TrendingUp, Receipt, ChevronRight, BarChart2 } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { formatCurrency } from '@/lib/utils'

interface TopItem { name: string; quantity: number; revenue: number }

export default function FinancialReportsPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const navigate = useNavigate()

  const { data: metrics } = useQuery<any>({ queryKey: ['dashboard-metrics', branchId, 'THIS_MONTH'], queryFn: () => api.get<{ data: any }>('/branches/' + branchId + '/dashboard/metrics?filter=THIS_MONTH').then(extractData), enabled: !!branchId })
  const { data: topItems = [], isLoading } = useQuery<TopItem[]>({ queryKey: ['top-items', branchId], queryFn: () => api.get<{ data: TopItem[] }>('/branches/' + branchId + '/dashboard/top-items?filter=THIS_MONTH').then(extractData), enabled: !!branchId })

  const reportCards = [
    { title: 'Profit & Loss Statement', desc: 'Full P&L with revenue, COGS, and net profit breakdown', icon: TrendingUp, color: 'bg-green-100', iconColor: 'text-green-700', value: metrics ? 'Net: ' + formatCurrency(metrics.netProfit) : '-', href: '/finance/pnl' },
    { title: 'Sales Report', desc: 'Revenue trends, top items, and category performance', icon: BarChart2, color: 'bg-blue-100', iconColor: 'text-blue-700', value: metrics ? formatCurrency(metrics.todayRevenue) + ' this month' : '-', href: '/finance/revenue' },
    { title: 'Expense Report', desc: 'All recorded expenses by category and date', icon: Receipt, color: 'bg-orange-100', iconColor: 'text-orange-700', value: metrics ? 'Expenses: ' + formatCurrency(metrics.totalExpenses) : '-', href: '/expenses' },
  ]

  const columns: Column<TopItem>[] = [
    { key: 'name', header: 'Menu Item', cell: r => <span className='font-medium'>{r.name}</span> },
    { key: 'quantity', header: 'Units Sold', cell: r => <span className='font-semibold'>{r.quantity}</span> },
    { key: 'revenue', header: 'Revenue', cell: r => <span className='font-bold text-primary'>{formatCurrency(r.revenue)}</span> },
  ]

  return (
    <div className='space-y-6'>
      <div><h1 className='text-2xl font-bold'>Financial Reports</h1><p className='text-sm text-muted-foreground'>Comprehensive financial analysis for your restaurant</p></div>
      <div className='grid gap-4 md:grid-cols-3'>
        {reportCards.map(card => (
          <Card key={card.title} className='hover:shadow-medium transition-all cursor-pointer' onClick={() => navigate(card.href)}>
            <CardContent className='p-5'>
              <div className='flex items-start justify-between'>
                <div className='space-y-2 flex-1'>
                  <div className={'h-9 w-9 rounded-lg flex items-center justify-center ' + card.color}><card.icon className={'h-5 w-5 ' + card.iconColor} /></div>
                  <p className='font-semibold'>{card.title}</p>
                  <p className='text-xs text-muted-foreground'>{card.desc}</p>
                  <p className='text-sm font-medium text-primary'>{card.value}</p>
                </div>
                <ChevronRight className='h-4 w-4 text-muted-foreground mt-1' />
              </div>
              <Button variant='outline' size='sm' className='w-full mt-4 h-8 text-xs' onClick={e => { e.stopPropagation(); navigate(card.href) }}>View Report</Button>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle>Top Selling Items This Month</CardTitle><CardDescription>Products driving the most revenue</CardDescription></CardHeader>
        <CardContent className='p-0'>
          {topItems.length === 0 && !isLoading ? (
            <div className='p-8 text-center text-muted-foreground'>
              <BarChart2 className='h-10 w-10 mx-auto mb-3 opacity-30' />
              <p>No sales data available yet. Orders will appear here once they are completed.</p>
            </div>
          ) : (
            <DataTable columns={columns} data={topItems.slice(0,10)} loading={isLoading} emptyMessage='No sales data' />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
