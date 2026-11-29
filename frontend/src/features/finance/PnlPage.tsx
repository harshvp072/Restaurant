import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line } from 'recharts'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'
import { TrendingUp, TrendingDown } from 'lucide-react'

type Period = 'TODAY' | 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'THIS_MONTH' | 'THIS_YEAR'

interface PnlData {
  revenue: { food: number; beverage: number; other: number; discounts: number; refunds: number; total: number }
  cogs: { ingredientCost: number; total: number }
  grossProfit: number; grossMargin: number
  operatingExpenses: { salaries: number; rent: number; utilities: number; marketing: number; other: number; total: number }
  netProfit: number; netMargin: number; foodCostPct: number
  trendData: { date: string; revenue: number; cogs: number; grossProfit: number; netProfit: number }[]
  expenseBreakdown: { category: string; amount: number }[]
}

export default function PnlPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const [period, setPeriod] = useState<Period>('THIS_MONTH')

  const { data: pnl, isLoading } = useQuery<PnlData>({
    queryKey: ['pnl', branchId, period],
    queryFn: () => api.get<{ data: PnlData }>(`/branches/${branchId}/reports/pnl`, { params: { filter: period } }).then(extractData),
    enabled: !!branchId,
  })

  const PERIODS: { label: string; value: Period }[] = [
    { label: 'Today', value: 'TODAY' }, { label: '7 Days', value: 'LAST_7_DAYS' },
    { label: '30 Days', value: 'LAST_30_DAYS' }, { label: 'This Month', value: 'THIS_MONTH' },
    { label: 'This Year', value: 'THIS_YEAR' },
  ]

  const PnlRow = ({ label, value, indent = 0, bold = false, positive }: { label: string; value: number; indent?: number; bold?: boolean; positive?: boolean }) => (
    <div className={`flex items-center justify-between py-2 border-b border-border/50 last:border-0 ${bold ? 'font-bold' : ''}`} style={{ paddingLeft: indent * 16 }}>
      <span className={bold ? '' : 'text-muted-foreground'}>{label}</span>
      <span className={
        positive === true ? 'text-green-600' :
        positive === false ? 'text-red-600' :
        value >= 0 ? 'text-foreground' : 'text-red-600'
      }>
        {value >= 0 ? formatCurrency(value) : `(${formatCurrency(Math.abs(value))})`}
      </span>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Profit & Loss Statement</h1>
          <p className="text-sm text-muted-foreground">Financial performance using actual consumption data</p>
        </div>
        <div className="flex gap-1">
          {PERIODS.map(p => (
            <Button key={p.value} size="sm" variant={period === p.value ? 'default' : 'outline'} className="h-8 text-xs"
              onClick={() => setPeriod(p.value)}>
              {p.label}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : pnl ? (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-muted-foreground uppercase">Total Revenue</p>
                <p className="text-3xl font-bold mt-1 text-green-600">{formatCurrency(pnl.revenue.total)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-muted-foreground uppercase">Gross Profit</p>
                <p className={`text-3xl font-bold mt-1 ${pnl.grossProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(pnl.grossProfit)}
                </p>
                <p className="text-xs text-muted-foreground">Margin: {pnl.grossMargin.toFixed(1)}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-muted-foreground uppercase">Net Profit</p>
                <div className={`flex items-center gap-2 mt-1 ${pnl.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {pnl.netProfit >= 0 ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
                  <p className="text-3xl font-bold">{formatCurrency(Math.abs(pnl.netProfit))}</p>
                </div>
                <p className="text-xs text-muted-foreground">Margin: {pnl.netMargin.toFixed(1)}%</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* P&L Statement */}
            <Card>
              <CardHeader><CardTitle>Detailed P&L Statement</CardTitle></CardHeader>
              <CardContent>
                <div className="text-sm space-y-0">
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Revenue</p>
                  <PnlRow label="Food Sales" value={pnl.revenue.food} indent={1} positive />
                  <PnlRow label="Beverage Sales" value={pnl.revenue.beverage} indent={1} positive />
                  <PnlRow label="Other Sales" value={pnl.revenue.other} indent={1} positive />
                  <PnlRow label="Discounts" value={-pnl.revenue.discounts} indent={1} positive={false} />
                  <PnlRow label="Refunds" value={-pnl.revenue.refunds} indent={1} positive={false} />
                  <PnlRow label="Net Revenue" value={pnl.revenue.total} bold />

                  <div className="pt-3">
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Cost of Goods Sold</p>
                    <PnlRow label="Ingredient Consumption Cost" value={pnl.cogs.ingredientCost} indent={1} positive={false} />
                    <PnlRow label="Total COGS" value={pnl.cogs.total} bold positive={false} />
                  </div>

                  <div className="pt-3 bg-green-50 dark:bg-green-950/20 -mx-5 px-5 rounded">
                    <PnlRow label={`Gross Profit (${pnl.grossMargin.toFixed(1)}% margin)`} value={pnl.grossProfit} bold positive={pnl.grossProfit >= 0} />
                  </div>

                  <div className="pt-3">
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Operating Expenses</p>
                    <PnlRow label="Salaries & Payroll" value={pnl.operatingExpenses.salaries} indent={1} />
                    <PnlRow label="Rent" value={pnl.operatingExpenses.rent} indent={1} />
                    <PnlRow label="Utilities" value={pnl.operatingExpenses.utilities} indent={1} />
                    <PnlRow label="Marketing" value={pnl.operatingExpenses.marketing} indent={1} />
                    <PnlRow label="Other Expenses" value={pnl.operatingExpenses.other} indent={1} />
                    <PnlRow label="Total Operating Expenses" value={pnl.operatingExpenses.total} bold positive={false} />
                  </div>

                  <div className="pt-3 bg-green-50 dark:bg-green-950/20 -mx-5 px-5 rounded">
                    <PnlRow label={`Net Operating Profit (${pnl.netMargin.toFixed(1)}% margin)`} value={pnl.netProfit} bold positive={pnl.netProfit >= 0} />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Charts */}
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Revenue vs Costs Trend</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={pnl.trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                      <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} formatter={(v: number) => formatCurrency(v)} />
                      <Legend />
                      <Bar dataKey="revenue" fill="#16a34a" name="Revenue" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="cogs" fill="#f97316" name="COGS" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Profit Trend</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={160}>
                    <LineChart data={pnl.trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} formatter={(v: number) => formatCurrency(v)} />
                      <Legend />
                      <Line type="monotone" dataKey="grossProfit" stroke="#22c55e" strokeWidth={2} dot={false} name="Gross Profit" />
                      <Line type="monotone" dataKey="netProfit" stroke="#3b82f6" strokeWidth={2} dot={false} name="Net Profit" />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">Connect your database to view P&L data</p>
        </div>
      )}
    </div>
  )
}
