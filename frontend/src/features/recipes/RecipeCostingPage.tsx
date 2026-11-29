import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatPercent } from '@/lib/utils'
import { TrendingUp, TrendingDown, AlertCircle } from 'lucide-react'

interface RecipeCosting {
  id: string; name: string; menuItemName?: string
  totalCost: number; costPerServing: number; sellingPrice?: number
  grossProfit?: number; foodCostPct?: number; profitMargin?: number
}

export default function RecipeCostingPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''

  const { data: costings = [], isLoading } = useQuery<RecipeCosting[]>({
    queryKey: ['recipe-costings', branchId],
    queryFn: () => api.get<{ data: RecipeCosting[] }>(`/branches/${branchId}/recipes/costing-summary`).then(extractData),
    enabled: !!branchId,
  })

  const avgFoodCost = costings.length
    ? costings.filter(c => c.foodCostPct != null).reduce((s, c) => s + (c.foodCostPct ?? 0), 0) / costings.filter(c => c.foodCostPct != null).length
    : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Recipe Costing</h1>
        <p className="text-sm text-muted-foreground">Profitability analysis of all recipes based on current ingredient costs</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground uppercase">Total Recipes</p>
            <p className="text-3xl font-bold mt-1">{costings.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground uppercase">Avg. Food Cost %</p>
            <p className={`text-3xl font-bold mt-1 ${avgFoodCost > 35 ? 'text-orange-600' : 'text-green-600'}`}>
              {avgFoodCost.toFixed(1)}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground uppercase">High Food Cost (&gt;40%)</p>
            <p className="text-3xl font-bold mt-1 text-red-500">
              {costings.filter(c => (c.foodCostPct ?? 0) > 40).length}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recipe Cost Analysis</CardTitle>
          <CardDescription>Sorted by food cost percentage (higher = less profitable)</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 bg-muted rounded animate-pulse" />)}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  {['Recipe', 'Menu Item', 'Cost/Serving', 'Selling Price', 'Gross Profit', 'Food Cost %', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {costings.sort((a, b) => (b.foodCostPct ?? 0) - (a.foodCostPct ?? 0)).map(recipe => {
                  const pct = recipe.foodCostPct ?? 0
                  const status = pct > 40 ? 'High' : pct > 30 ? 'Medium' : 'Good'
                  const statusVariant = pct > 40 ? 'destructive' : pct > 30 ? 'warning' : 'success'
                  return (
                    <tr key={recipe.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{recipe.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{recipe.menuItemName || '—'}</td>
                      <td className="px-4 py-3 text-orange-600 font-semibold">{formatCurrency(recipe.costPerServing)}</td>
                      <td className="px-4 py-3">{recipe.sellingPrice ? formatCurrency(recipe.sellingPrice) : '—'}</td>
                      <td className="px-4 py-3">
                        {recipe.grossProfit != null ? (
                          <span className={`flex items-center gap-1 font-semibold ${recipe.grossProfit >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                            {recipe.grossProfit >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                            {formatCurrency(recipe.grossProfit)}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {pct > 0 ? (
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div className="h-full rounded-full" style={{
                                width: `${Math.min(pct, 100)}%`,
                                background: pct > 40 ? '#ef4444' : pct > 30 ? '#f97316' : '#16a34a'
                              }} />
                            </div>
                            <span className={`font-semibold ${pct > 40 ? 'text-red-500' : pct > 30 ? 'text-orange-600' : 'text-green-600'}`}>
                              {pct.toFixed(1)}%
                            </span>
                          </div>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusVariant as 'destructive' | 'warning' | 'success'}>{status}</Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
