import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency, formatDate, statusColor } from '@/lib/utils'
import { Search, Eye, XCircle, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'

interface Order {
  id: string; orderNumber: string; orderType: string; status: string
  tableNumber?: string; customerName?: string; totalAmount: number
  itemCount?: number; createdAt: string; cashierName?: string
}

interface OrderItem { name: string; quantity: number; unitPrice: number; totalPrice: number; status: string; specialInstructions?: string }
interface OrderDetail extends Order {
  subtotal: number; discountAmount: number; taxAmount: number; serviceCharge: number
  items: OrderItem[]; specialInstructions?: string
}

const ORDER_STATUSES = ['ALL', 'PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED', 'COMPLETED', 'CANCELLED']

export default function OrdersPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<OrderDetail | null>(null)

  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ['orders', branchId, statusFilter],
    queryFn: () => api.get<{ data: Order[] }>(`/branches/${branchId}/orders`, {
      params: statusFilter !== 'ALL' ? { status: statusFilter } : {}
    }).then(extractData),
    enabled: !!branchId,
    refetchInterval: 15000,
  })

  const updateStatusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.put(`/branches/${branchId}/orders/${id}/status`, { status }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['orders'] }); toast.success('Order status updated') },
    onError: () => toast.error('Failed to update status'),
  })

  const cancelMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.post(`/branches/${branchId}/orders/${id}/cancel`, { reason }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['orders'] }); toast.success('Order cancelled') },
  })

  const viewOrder = async (id: string) => {
    const detail = await api.get<{ data: OrderDetail }>(`/branches/${branchId}/orders/${id}`).then(extractData)
    setSelectedOrder(detail)
  }

  const filtered = orders.filter(o => !search || o.orderNumber.includes(search) || (o.customerName || '').toLowerCase().includes(search.toLowerCase()))

  const nextStatus: Record<string, string> = {
    PENDING: 'CONFIRMED', CONFIRMED: 'PREPARING', PREPARING: 'READY', READY: 'SERVED', SERVED: 'COMPLETED'
  }

  const columns: Column<Order>[] = [
    { key: 'orderNumber', header: 'Order #', cell: r => <span className="font-mono font-semibold">#{r.orderNumber}</span> },
    { key: 'createdAt', header: 'Time', cell: r => formatDate(r.createdAt, 'hh:mm a') },
    { key: 'orderType', header: 'Type', cell: r => <Badge variant="secondary" className="text-[10px]">{r.orderType.replace('_', '-')}</Badge> },
    { key: 'tableNumber', header: 'Table', cell: r => r.tableNumber ? `T${r.tableNumber}` : '—' },
    { key: 'customerName', header: 'Customer', cell: r => r.customerName || 'Walk-in' },
    { key: 'itemCount', header: 'Items', cell: r => r.itemCount ?? '—' },
    { key: 'totalAmount', header: 'Total', cell: r => <span className="font-semibold">{formatCurrency(r.totalAmount)}</span> },
    {
      key: 'status', header: 'Status',
      cell: r => <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(r.status)}`}>{r.status}</span>,
    },
    {
      key: 'id', header: 'Actions', headerClassName: 'text-right',
      cell: r => (
        <div className="flex gap-1 justify-end">
          <Button size="icon-sm" variant="outline" onClick={() => viewOrder(r.id)} title="View">
            <Eye className="h-3 w-3" />
          </Button>
          {nextStatus[r.status] && (
            <Button size="sm" variant="outline" className="text-xs h-7"
              onClick={() => updateStatusMut.mutate({ id: r.id, status: nextStatus[r.status] })}>
              → {nextStatus[r.status]}
            </Button>
          )}
          {!['COMPLETED', 'CANCELLED'].includes(r.status) && (
            <Button size="icon-sm" variant="outline" className="text-destructive" title="Cancel"
              onClick={() => { const reason = prompt('Cancellation reason?'); if (reason) cancelMut.mutate({ id: r.id, reason }) }}>
              <XCircle className="h-3 w-3" />
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Orders</h1>
        <p className="text-sm text-muted-foreground">{orders.length} orders</p>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input className="pl-8 w-56" placeholder="Search orders..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1 flex-wrap">
          {ORDER_STATUSES.map(s => (
            <Button key={s} size="sm" variant={statusFilter === s ? 'default' : 'outline'} className="h-8 text-xs"
              onClick={() => setStatusFilter(s)}>
              {s === 'ALL' ? 'All' : s}
            </Button>
          ))}
        </div>
      </div>

      <DataTable columns={columns} data={filtered} loading={isLoading} emptyMessage="No orders found" />

      {/* Order detail panel */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Order #{selectedOrder.orderNumber}</CardTitle>
                <button onClick={() => setSelectedOrder(null)} className="text-muted-foreground hover:text-foreground">✕</button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-muted-foreground">Type:</span> {selectedOrder.orderType}</div>
                <div><span className="text-muted-foreground">Status:</span> <span className={`font-medium ${statusColor(selectedOrder.status).split(' ')[1]}`}>{selectedOrder.status}</span></div>
                {selectedOrder.tableNumber && <div><span className="text-muted-foreground">Table:</span> {selectedOrder.tableNumber}</div>}
                {selectedOrder.customerName && <div><span className="text-muted-foreground">Customer:</span> {selectedOrder.customerName}</div>}
              </div>
              <div>
                <p className="text-sm font-semibold mb-2">Items</p>
                {selectedOrder.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm py-1 border-b border-border last:border-0">
                    <span>{item.quantity}× {item.name}</span>
                    <span className="font-medium">{formatCurrency(item.totalPrice)}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(selectedOrder.subtotal)}</span></div>
                {selectedOrder.discountAmount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatCurrency(selectedOrder.discountAmount)}</span></div>}
                <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>{formatCurrency(selectedOrder.taxAmount)}</span></div>
                <div className="flex justify-between font-bold text-base border-t border-border pt-1"><span>Total</span><span>{formatCurrency(selectedOrder.totalAmount)}</span></div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
