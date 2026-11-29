import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, AlertTriangle, Search, ArrowDown, ArrowUp } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { formatCurrency } from '@/lib/utils'

interface Ingredient {
  id: string; name: string; baseUnit: string; currentStock: number
  minStockLevel: number; maxStockLevel?: number; avgPurchaseCost: number
  latestPurchaseCost: number; categoryId?: string; categoryName?: string
  storageLocation?: string; isActive: boolean
}

interface IngredientCategory { id: string; name: string }

const schema = z.object({
  name: z.string().min(1, 'Name required'),
  baseUnit: z.enum(['kg', 'g', 'L', 'ml', 'pcs', 'pkt']),
  categoryId: z.string().optional(),
  minStockLevel: z.coerce.number().min(0),
  maxStockLevel: z.coerce.number().optional(),
  storageLocation: z.string().optional(),
  latestPurchaseCost: z.coerce.number().min(0, 'Must be >= 0'),
})
type FormData = z.infer<typeof schema>

const stockOpSchema = z.object({
  quantity: z.coerce.number().min(0.001, 'Must be > 0'),
  unit: z.string().min(1),
  notes: z.string().optional(),
  unitCost: z.coerce.number().optional(),
})
type StockOpData = z.infer<typeof stockOpSchema>

const ingApi = {
  getAll: (branchId: string) =>
    api.get<{ data: Ingredient[] }>(`/branches/${branchId}/ingredients`).then(extractData),
  getCategories: (branchId: string) =>
    api.get<{ data: IngredientCategory[] }>(`/branches/${branchId}/ingredients/categories`).then(extractData),
  create: (branchId: string, data: FormData) =>
    api.post<{ data: Ingredient }>(`/branches/${branchId}/ingredients`, data).then(extractData),
  update: (branchId: string, id: string, data: FormData) =>
    api.put<{ data: Ingredient }>(`/branches/${branchId}/ingredients/${id}`, data).then(extractData),
  delete: (branchId: string, id: string) =>
    api.delete(`/branches/${branchId}/ingredients/${id}`),
  stockIn: (branchId: string, ingredientId: string, data: StockOpData) =>
    api.post(`/branches/${branchId}/inventory/stock-in`, { ingredientId, ...data }),
  stockOut: (branchId: string, ingredientId: string, data: StockOpData) =>
    api.post(`/branches/${branchId}/inventory/stock-out`, { ingredientId, ...data }),
}

export default function IngredientsPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Ingredient | null>(null)
  const [stockOp, setStockOp] = useState<{ type: 'IN' | 'OUT'; ingredient: Ingredient } | null>(null)
  const [search, setSearch] = useState('')

  const { data: ingredients = [], isLoading } = useQuery({
    queryKey: ['ingredients', branchId],
    queryFn: () => ingApi.getAll(branchId),
    enabled: !!branchId,
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['ingredient-categories', branchId],
    queryFn: () => ingApi.getCategories(branchId),
    enabled: !!branchId,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { baseUnit: 'kg', minStockLevel: 0, latestPurchaseCost: 0 },
  })

  const { register: regStock, handleSubmit: handleStock, reset: resetStock, watch: watchStock } = useForm<StockOpData>({
    resolver: zodResolver(stockOpSchema) as any,
  })

  const createMut = useMutation({
    mutationFn: (d: FormData) => ingApi.create(branchId, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['ingredients'] }); setShowForm(false); reset(); toast.success('Ingredient created') },
    onError: () => toast.error('Failed to create'),
  })

  const updateMut = useMutation({
    mutationFn: (d: FormData) => ingApi.update(branchId, editing!.id, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['ingredients'] }); setEditing(null); setShowForm(false); reset(); toast.success('Updated') },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => ingApi.delete(branchId, id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['ingredients'] }); toast.success('Deleted') },
    onError: () => toast.error('Cannot delete â€” ingredient may be in use'),
  })

  const stockMut = useMutation({
    mutationFn: (d: StockOpData) => {
      const fn = stockOp!.type === 'IN' ? ingApi.stockIn : ingApi.stockOut
      return fn(branchId, stockOp!.ingredient.id, d)
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['ingredients'] }); setStockOp(null); resetStock(); toast.success(`Stock ${stockOp?.type === 'IN' ? 'added' : 'removed'}`) },
    onError: () => toast.error('Stock operation failed'),
  })

  const openEdit = (ing: Ingredient) => {
    setEditing(ing)
    reset({
      name: ing.name, baseUnit: ing.baseUnit as FormData['baseUnit'],
      categoryId: ing.categoryId, minStockLevel: ing.minStockLevel,
      maxStockLevel: ing.maxStockLevel, storageLocation: ing.storageLocation,
      latestPurchaseCost: ing.latestPurchaseCost,
    })
    setShowForm(true)
  }

  const filtered = ingredients.filter(i => !search || i.name.toLowerCase().includes(search.toLowerCase()))
  const lowStock = ingredients.filter(i => i.currentStock <= i.minStockLevel)

  const columns: Column<Ingredient>[] = [
    { key: 'name', header: 'Ingredient', cell: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'categoryName', header: 'Category', cell: (r) => r.categoryName || 'â€”' },
    {
      key: 'currentStock', header: 'Stock', sortable: true,
      cell: (r) => (
        <div className="flex items-center gap-2">
          <span className={r.currentStock <= r.minStockLevel ? 'text-red-600 font-semibold' : 'font-medium'}>
            {r.currentStock.toFixed(3)} {r.baseUnit}
          </span>
          {r.currentStock <= r.minStockLevel && <AlertTriangle className="h-3 w-3 text-orange-500" />}
        </div>
      ),
    },
    { key: 'minStockLevel', header: 'Min Level', cell: (r) => `${r.minStockLevel} ${r.baseUnit}` },
    { key: 'avgPurchaseCost', header: 'Avg Cost', cell: (r) => `${formatCurrency(r.avgPurchaseCost)}/${r.baseUnit}` },
    { key: 'latestPurchaseCost', header: 'Latest Cost', cell: (r) => `${formatCurrency(r.latestPurchaseCost)}/${r.baseUnit}` },
    { key: 'storageLocation', header: 'Location', cell: (r) => r.storageLocation || 'â€”' },
    {
      key: 'id', header: 'Actions', headerClassName: 'text-right',
      cell: (r) => (
        <div className="flex gap-1 justify-end">
          <Button size="icon-sm" variant="outline" title="Stock In" onClick={() => { setStockOp({ type: 'IN', ingredient: r }); resetStock({ unit: r.baseUnit } as any) }}>
            <ArrowDown className="h-3 w-3 text-green-600" />
          </Button>
          <Button size="icon-sm" variant="outline" title="Stock Out" onClick={() => { setStockOp({ type: 'OUT', ingredient: r }); resetStock({ unit: r.baseUnit } as any) }}>
            <ArrowUp className="h-3 w-3 text-orange-600" />
          </Button>
          <Button size="icon-sm" variant="outline" onClick={() => openEdit(r)}>
            <Pencil className="h-3 w-3" />
          </Button>
          <Button size="icon-sm" variant="outline" className="text-destructive" onClick={() => { if (confirm('Delete?')) deleteMut.mutate(r.id) }}>
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Ingredients</h1>
          <p className="text-sm text-muted-foreground">
            {ingredients.length} ingredients Â· {lowStock.length > 0 && <span className="text-orange-600 font-medium">{lowStock.length} low stock</span>}
          </p>
        </div>
        <Button onClick={() => { setEditing(null); reset({ baseUnit: 'kg', minStockLevel: 0, latestPurchaseCost: 0 }); setShowForm(true) }}>
          <Plus className="h-4 w-4 mr-2" />Add Ingredient
        </Button>
      </div>

      {/* Add/Edit form */}
      {showForm && (
        <Card>
          <CardHeader><CardTitle>{editing ? 'Edit Ingredient' : 'Add Ingredient'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(d => editing ? updateMut.mutate(d) : createMut.mutate(d))} className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Name *</Label>
                <Input {...register('name')} placeholder="e.g. Paneer" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>Base Unit *</Label>
                <select {...register('baseUnit')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="kg">Kilogram (kg)</option>
                  <option value="g">Gram (g)</option>
                  <option value="L">Litre (L)</option>
                  <option value="ml">Millilitre (ml)</option>
                  <option value="pcs">Pieces (pcs)</option>
                  <option value="pkt">Packet (pkt)</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Category</Label>
                <select {...register('categoryId')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">None</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <Label>Latest Purchase Cost (per base unit)</Label>
                <Input {...register('latestPurchaseCost')} type="number" step="0.01" placeholder="â‚¹ per kg/L/pcs" />
                {errors.latestPurchaseCost && <p className="text-xs text-destructive">{errors.latestPurchaseCost.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>Min Stock Level</Label>
                <Input {...register('minStockLevel')} type="number" step="0.001" />
              </div>
              <div className="space-y-1">
                <Label>Max Stock Level</Label>
                <Input {...register('maxStockLevel')} type="number" step="0.001" />
              </div>
              <div className="space-y-1">
                <Label>Storage Location</Label>
                <Input {...register('storageLocation')} placeholder="e.g. Cold Storage A" />
              </div>
              <div className="col-span-2 flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditing(null) }}>Cancel</Button>
                <Button type="submit" loading={createMut.isPending || updateMut.isPending}>
                  {editing ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Stock operation modal */}
      {stockOp && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className={stockOp.type === 'IN' ? 'text-green-600' : 'text-orange-600'}>
              {stockOp.type === 'IN' ? 'â†“ Stock In' : 'â†‘ Stock Out'} â€” {stockOp.ingredient.name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStock(d => stockMut.mutate(d))} className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label>Quantity *</Label>
                <Input {...regStock('quantity')} type="number" step="0.001" autoFocus />
              </div>
              <div className="space-y-1">
                <Label>Unit</Label>
                <select {...regStock('unit')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  {['kg','g','L','ml','pcs','pkt'].map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              {stockOp.type === 'IN' && (
                <div className="space-y-1">
                  <Label>Unit Cost (â‚¹)</Label>
                  <Input {...regStock('unitCost')} type="number" step="0.01" />
                </div>
              )}
              <div className="col-span-3 space-y-1">
                <Label>Notes</Label>
                <Input {...regStock('notes')} placeholder="Optional notes..." />
              </div>
              <div className="col-span-3 flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => setStockOp(null)}>Cancel</Button>
                <Button type="submit" variant={stockOp.type === 'IN' ? 'success' : 'warning'} loading={stockMut.isPending}>
                  Confirm {stockOp.type === 'IN' ? 'Stock In' : 'Stock Out'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input className="pl-8 max-w-sm" placeholder="Search ingredients..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <DataTable columns={columns} data={filtered} loading={isLoading} emptyMessage="No ingredients found" />
    </div>
  )
}


