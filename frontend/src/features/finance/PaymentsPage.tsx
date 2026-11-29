import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CreditCard, Banknote, Smartphone, Wallet } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { MetricCard } from '@/components/shared/MetricCard'
import { formatCurrency, formatDate } from '@/lib/utils'

interface Order { id: string; orderNumber: string; customerName?: string; totalAmount: number; paidAmount: number; status: string; createdAt: string; orderType: string }

const METHOD_ICONS: Record<string, React.ReactNode> = {
  CASH: <Banknote className='h-3.5 w-3.5' />,
  CARD: <CreditCard className='h-3.5 w-3.5' />,
  UPI: <Smartphone className='h-3.5 w-3.5' />,
  WALLET: <Wallet className='h-3.5 w-3.5' />,
}

export default function PaymentsPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const [methodFilter, setMethodFilter] = useState('')
  const [period, setPeriod] = useState('THIS_MONTH')

  const { data: orders = [], isLoading } = useQuery<Order[]>({ queryKey: ['orders-completed', branchId, period], queryFn: () => api.get<{ data: Order[] }>('/branches/' + branchId + '/orders?status=COMPLETED').then(extractData), enabled: !!branchId })

  const totalRevenue = orders.reduce((s, o) => s + o.totalAmount, 0)
  const totalCash = orders.reduce((s, o) => s + o.paidAmount, 0)

  const columns: Column<Order>[] = [
    { key: 'createdAt', header: 'Date', cell: r => formatDate(r.createdAt, 'dd MMM, hh:mm a') },
    { key: 'orderNumber', header: 'Order #', cell: r => <span className='font-mono font-semibold'>#{r.orderNumber}</span> },
    { key: 'customerName', header: 'Customer', cell: r => r.customerName || 'Walk-in' },
    { key: 'orderType', header: 'Type', cell: r => <Badge variant='secondary' className='text-[10px]'>{r.orderType.replace('_', '-')}</Badge> },
    { key: 'totalAmount', header: 'Amount', cell: r => <span className='font-bold text-primary'>{formatCurrency(r.totalAmount)}</span> },
    { key: 'paidAmount', header: 'Paid', cell: r => <span className='font-semibold text-green-600'>{formatCurrency(r.paidAmount)}</span> },
    { key: 'status', header: 'Status', cell: r => <Badge variant='success'>{r.status}</Badge> },
  ]

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div><h1 className='text-2xl font-bold'>Payments</h1><p className='text-sm text-muted-foreground'>All completed payment transactions</p></div>
        <div className='flex gap-1'>
          {['TODAY', 'LAST_7_DAYS', 'THIS_MONTH'].map(p => <Button key={p} size='sm' variant={period === p ? 'default' : 'outline'} className='h-8 text-xs' onClick={() => setPeriod(p)}>{p.replace('_', ' ')}</Button>)}
        </div>
      </div>
      <div className='grid gap-4 md:grid-cols-3'>
        <MetricCard title='Total Collected' value={formatCurrency(totalRevenue)} icon={CreditCard} iconBg='bg-green-100' iconColor='text-green-700' loading={isLoading} />
        <MetricCard title='Transactions' value={orders.length} icon={Banknote} iconBg='bg-blue-100' iconColor='text-blue-700' loading={isLoading} />
        <MetricCard title='Avg. Transaction' value={orders.length > 0 ? formatCurrency(totalRevenue / orders.length) : formatCurrency(0)} icon={Smartphone} iconBg='bg-purple-100' iconColor='text-purple-700' loading={isLoading} />
      </div>
      {orders.length === 0 && !isLoading ? (
        <div className='rounded-xl border border-dashed border-border p-12 text-center'>
          <CreditCard className='h-10 w-10 text-muted-foreground/40 mx-auto mb-3' />
          <p className='font-medium text-muted-foreground'>No payment records for this period</p>
          <p className='text-sm text-muted-foreground mt-1'>Completed orders with payments will appear here</p>
        </div>
      ) : (
        <DataTable columns={columns} data={orders} loading={isLoading} emptyMessage='No payments for this period' />
      )}
    </div>
  )
}
