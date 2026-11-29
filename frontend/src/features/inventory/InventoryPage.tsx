import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MetricCard } from '@/components/shared/MetricCard'
import { formatCurrency } from '@/lib/utils'
import { Package, AlertTriangle, TrendingDown, ArrowRight } from 'lucide-react'

interface InventorySummary {
  totalIngredients: number; lowStockCount: number; outOfStockCount: number
  totalValue: number; expiringCount: number
}

interface LowStockItem {
  id: string; name: string; currentStock: number; minStockLevel: number; unit: string
}

export default function InventoryPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const navigate = useNavigate()

  const { data: summary, isLoading } = useQuery<InventorySummary>({
    queryKey: ['inventory-summary', branchId],
    queryFn: () => api.get<{ data: InventorySummary }>(`/branches/${branchId}/inventory/summary`).then(extractData),
    enabled: !!branchId,
  })

  const { data: lowStock = [] } = useQuery<LowStockItem[]>({
    queryKey: ['low-stock', branchId],
    queryFn: () => api.get<{ data: LowStockItem[] }>(`/branches/${branchId}/ingredients/low-stock`).then(extractData),
    enabled: !!branchId,
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inventory Dashboard</h1>
          <p className="text-sm text-muted-foreground">Real-time stock overview</p>
        </div>
        <Button onClick={() => navigate('/inventory/ingredients')}>
          Manage Ingredients <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <MetricCard title="Total Ingredients" value={summary?.totalIngredients ?? '—'}
          icon={Package} iconBg="bg-blue-100" iconColor="text-blue-700" loading={isLoading} />
        <MetricCard title="Low Stock Items" value={summary?.lowStockCount ?? '—'}
          icon={AlertTriangle} iconBg="bg-orange-100" iconColor="text-orange-700" loading={isLoading} />
        <MetricCard title="Out of Stock" value={summary?.outOfStockCount ?? '—'}
          icon={TrendingDown} iconBg="bg-red-100" iconColor="text-red-700" loading={isLoading} />
        <MetricCard title="Total Inventory Value" value={summary ? formatCurrency(summary.totalValue) : '—'}
          icon={Package} iconBg="bg-green-100" iconColor="text-green-700" loading={isLoading} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-orange-500" /> Low Stock Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          {lowStock.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-green-600 font-medium">✓ All stock levels are healthy</p>
            </div>
          ) : (
            <div className="space-y-2">
              {lowStock.map(item => {
                const pct = (item.currentStock / item.minStockLevel) * 100
                return (
                  <div key={item.id} className="flex items-center gap-4 p-3 rounded-lg border border-orange-100 bg-orange-50 dark:bg-orange-950/20 dark:border-orange-900/30">
                    <Package className="h-4 w-4 text-orange-500 shrink-0" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Current: <span className="text-red-600 font-semibold">{item.currentStock.toFixed(3)} {item.unit}</span>
                        {' '} · Min: {item.minStockLevel} {item.unit}
                      </p>
                      <div className="mt-1 h-1 w-full bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-orange-500 rounded-full" style={{ width: `${Math.min(pct, 100)}%` }} />
                      </div>
                    </div>
                    <Badge variant="warning">Low Stock</Badge>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
