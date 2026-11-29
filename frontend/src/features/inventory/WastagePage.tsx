import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { formatDate, formatCurrency } from '@/lib/utils'

interface WastageRecord {
  id: string; ingredientName: string; quantity: number; unit: string
  estimatedCost: number; reason?: string; performedByName?: string; createdAt: string
}

interface Ingredient { id: string; name: string; baseUnit: string }

const schema = z.object({
  ingredientId: z.string().min(1, 'Select ingredient'),
  quantity: z.coerce.number().min(0.001, 'Must be > 0'),
  unit: z.string().min(1),
  reason: z.string().optional(),
})
type FormData = z.infer<typeof schema>

export default function WastagePage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)

  const { data: records = [], isLoading } = useQuery<WastageRecord[]>({
    queryKey: ['wastage', branchId],
    queryFn: () => api.get<{ data: WastageRecord[] }>(`/branches/${branchId}/inventory/transactions?type=WASTAGE`).then(extractData),
    enabled: !!branchId,
  })

  const { data: ingredients = [] } = useQuery<Ingredient[]>({
    queryKey: ['ingredients-list', branchId],
    queryFn: () => api.get<{ data: Ingredient[] }>(`/branches/${branchId}/ingredients`).then(extractData),
    enabled: !!branchId,
  })

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { unit: 'kg' },
  })

  const selectedIngId = watch('ingredientId')
  const selectedIng = ingredients.find(i => i.id === selectedIngId)

  const recordMut = useMutation({
    mutationFn: (d: FormData) => api.post(`/branches/${branchId}/inventory/wastage`, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['wastage'] }); qc.invalidateQueries({ queryKey: ['ingredients'] }); setShowForm(false); reset(); toast.success('Wastage recorded') },
    onError: () => toast.error('Failed to record wastage'),
  })

  const totalWastageCost = records.reduce((s, r) => s + (r.estimatedCost || 0), 0)

  const columns: Column<WastageRecord>[] = [
    { key: 'createdAt', header: 'Date', cell: r => formatDate(r.createdAt, 'dd MMM, hh:mm a') },
    { key: 'ingredientName', header: 'Ingredient', cell: r => <span className="font-medium">{r.ingredientName}</span> },
    { key: 'quantity', header: 'Quantity', cell: r => `${r.quantity.toFixed(3)} ${r.unit}` },
    { key: 'estimatedCost', header: 'Est. Cost', cell: r => r.estimatedCost > 0 ? <span className="text-red-600">{formatCurrency(r.estimatedCost)}</span> : 'â€”' },
    { key: 'reason', header: 'Reason', cell: r => r.reason || 'â€”' },
    { key: 'performedByName', header: 'Recorded By', cell: r => r.performedByName || 'â€”' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Wastage Tracking</h1>
          <p className="text-sm text-muted-foreground">
            Total wastage cost: <span className="text-red-600 font-semibold">{formatCurrency(totalWastageCost)}</span>
          </p>
        </div>
        <Button onClick={() => { reset({ unit: 'kg' }); setShowForm(true) }}>
          <Plus className="h-4 w-4 mr-2" />Record Wastage
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>Record Wastage</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(d => recordMut.mutate(d))} className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Ingredient *</Label>
                <select {...register('ingredientId')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">Select ingredient</option>
                  {ingredients.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
                {errors.ingredientId && <p className="text-xs text-destructive">{errors.ingredientId.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Quantity *</Label>
                  <Input {...register('quantity')} type="number" step="0.001" />
                </div>
                <div className="space-y-1">
                  <Label>Unit</Label>
                  <select {...register('unit')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                    {['kg','g','L','ml','pcs','pkt'].map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div className="col-span-2 space-y-1">
                <Label>Reason</Label>
                <Input {...register('reason')} placeholder="e.g. Expired, damaged, spilled..." />
              </div>
              <div className="col-span-2 flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button type="submit" variant="destructive" loading={recordMut.isPending}>Record Wastage</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <DataTable columns={columns} data={records} loading={isLoading} emptyMessage="No wastage records" />
    </div>
  )
}

