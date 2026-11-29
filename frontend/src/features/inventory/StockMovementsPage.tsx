import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { formatDate, formatCurrency } from '@/lib/utils'
import { Search } from 'lucide-react'

interface Transaction {
  id: string; ingredientName: string; transactionType: string
  quantity: number; unit: string; unitCost?: number
  referenceType?: string; notes?: string; performedByName?: string; createdAt: string
}

const typeVariant: Record<string, 'success' | 'warning' | 'destructive' | 'info' | 'secondary'> = {
  STOCK_IN: 'success', STOCK_OUT: 'warning', ADJUSTMENT: 'info', WASTAGE: 'destructive', TRANSFER: 'secondary', RETURN: 'info',
}

export default function StockMovementsPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')

  const { data: transactions = [], isLoading } = useQuery<Transaction[]>({
    queryKey: ['inventory-transactions', branchId],
    queryFn: () => api.get<{ data: Transaction[] }>(`/branches/${branchId}/inventory/transactions`).then(extractData),
    enabled: !!branchId,
  })

  const filtered = transactions.filter(t =>
    (!search || t.ingredientName.toLowerCase().includes(search.toLowerCase())) &&
    (!typeFilter || t.transactionType === typeFilter)
  )

  const columns: Column<Transaction>[] = [
    { key: 'createdAt', header: 'Date', cell: r => formatDate(r.createdAt, 'dd MMM, hh:mm a') },
    { key: 'ingredientName', header: 'Ingredient', cell: r => <span className="font-medium">{r.ingredientName}</span> },
    {
      key: 'transactionType', header: 'Type',
      cell: r => <Badge variant={typeVariant[r.transactionType] || 'secondary'}>{r.transactionType.replace('_', ' ')}</Badge>,
    },
    {
      key: 'quantity', header: 'Quantity',
      cell: r => (
        <span className={r.quantity > 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
          {r.quantity > 0 ? '+' : ''}{r.quantity.toFixed(3)} {r.unit}
        </span>
      ),
    },
    { key: 'unitCost', header: 'Unit Cost', cell: r => r.unitCost ? formatCurrency(r.unitCost) : '-' },
    { key: 'referenceType', header: 'Reference', cell: r => r.referenceType || '-' },
    { key: 'performedByName', header: 'By', cell: r => r.performedByName || '-' },
    { key: 'notes', header: 'Notes', cell: r => r.notes || '-' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Stock Movements</h1>
        <p className="text-sm text-muted-foreground">Complete inventory transaction ledger</p>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search ingredient..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="h-9 rounded-md border border-input bg-background px-3 text-sm" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">All Types</option>
          {['STOCK_IN','STOCK_OUT','ADJUSTMENT','WASTAGE','TRANSFER','RETURN'].map(t => (
            <option key={t} value={t}>{t.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      <DataTable columns={columns} data={filtered} loading={isLoading} emptyMessage="No transactions found" />
    </div>
  )
}
