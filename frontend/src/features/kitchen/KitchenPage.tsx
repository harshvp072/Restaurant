import React, { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDate } from '@/lib/utils'
import { ChefHat, Clock, CheckCircle2, Bell } from 'lucide-react'
import toast from 'react-hot-toast'

interface KitchenOrderItem { id: string; name: string; quantity: number; status: string; specialInstructions?: string }
interface KitchenOrder {
  id: string; orderNumber: string; orderType: string; tableNumber?: string
  status: string; createdAt: string; items: KitchenOrderItem[]
}

const ITEM_STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 border-yellow-200 text-yellow-800',
  PREPARING: 'bg-blue-100 border-blue-200 text-blue-800',
  READY: 'bg-green-100 border-green-200 text-green-800',
}

export default function KitchenPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()

  const { data: orders = [], isLoading } = useQuery<KitchenOrder[]>({
    queryKey: ['kitchen-queue', branchId],
    queryFn: () => api.get<{ data: KitchenOrder[] }>(`/branches/${branchId}/kitchen/queue`).then(extractData),
    enabled: !!branchId,
    refetchInterval: 10000,
  })

  const updateItemMut = useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: string }) =>
      api.put(`/branches/${branchId}/kitchen/order-items/${itemId}/status`, { status }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['kitchen-queue'] }) },
    onError: () => toast.error('Failed to update'),
  })

  const pending = orders.filter(o => o.status === 'CONFIRMED' || o.status === 'PENDING')
  const preparing = orders.filter(o => o.status === 'PREPARING')
  const ready = orders.filter(o => o.status === 'READY')

  const OrderCard = ({ order }: { order: KitchenOrder }) => {
    const elapsed = Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 60000)
    const isUrgent = elapsed > 20

    return (
      <Card className={`${isUrgent ? 'border-red-300' : 'border-border'}`}>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm">#{order.orderNumber}</CardTitle>
              <p className="text-xs text-muted-foreground">
                {order.tableNumber ? `Table ${order.tableNumber}` : order.orderType.replace('_', '-')}
              </p>
            </div>
            <div className="flex items-center gap-1 text-xs">
              <Clock className={`h-3 w-3 ${isUrgent ? 'text-red-500' : 'text-muted-foreground'}`} />
              <span className={isUrgent ? 'text-red-500 font-semibold' : 'text-muted-foreground'}>{elapsed}m</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {order.items.map(item => (
            <div key={item.id} className={`flex items-center gap-2 p-2 rounded border text-sm ${ITEM_STATUS_COLORS[item.status] || 'bg-muted'}`}>
              <span className="font-semibold">{item.quantity}×</span>
              <span className="flex-1 font-medium">{item.name}</span>
              {item.specialInstructions && (
                <span className="text-xs italic text-muted-foreground">({item.specialInstructions})</span>
              )}
              <div className="flex gap-1">
                {item.status === 'PENDING' && (
                  <Button size="icon-sm" variant="outline" className="h-6 w-6 text-blue-600 border-blue-300"
                    onClick={() => updateItemMut.mutate({ itemId: item.id, status: 'PREPARING' })}>
                    <ChefHat className="h-3 w-3" />
                  </Button>
                )}
                {item.status === 'PREPARING' && (
                  <Button size="icon-sm" variant="outline" className="h-6 w-6 text-green-600 border-green-300"
                    onClick={() => updateItemMut.mutate({ itemId: item.id, status: 'READY' })}>
                    <CheckCircle2 className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ChefHat className="h-6 w-6" /> Kitchen Display
          </h1>
          <p className="text-sm text-muted-foreground">Auto-refreshes every 10 seconds</p>
        </div>
        <div className="flex gap-3">
          <Badge variant="warning">{pending.length} Pending</Badge>
          <Badge variant="info">{preparing.length} Preparing</Badge>
          <Badge variant="success">{ready.length} Ready</Badge>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-48 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {/* Pending */}
          <div>
            <h2 className="text-sm font-semibold text-yellow-700 dark:text-yellow-400 mb-3 flex items-center gap-1">
              <Bell className="h-3.5 w-3.5" /> PENDING ({pending.length})
            </h2>
            <div className="space-y-3">
              {pending.map(o => <OrderCard key={o.id} order={o} />)}
              {pending.length === 0 && <p className="text-sm text-muted-foreground">No pending orders</p>}
            </div>
          </div>

          {/* Preparing */}
          <div>
            <h2 className="text-sm font-semibold text-blue-700 dark:text-blue-400 mb-3 flex items-center gap-1">
              <ChefHat className="h-3.5 w-3.5" /> PREPARING ({preparing.length})
            </h2>
            <div className="space-y-3">
              {preparing.map(o => <OrderCard key={o.id} order={o} />)}
              {preparing.length === 0 && <p className="text-sm text-muted-foreground">Nothing preparing</p>}
            </div>
          </div>

          {/* Ready */}
          <div>
            <h2 className="text-sm font-semibold text-green-700 dark:text-green-400 mb-3 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> READY ({ready.length})
            </h2>
            <div className="space-y-3">
              {ready.map(o => <OrderCard key={o.id} order={o} />)}
              {ready.length === 0 && <p className="text-sm text-muted-foreground">Nothing ready</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
