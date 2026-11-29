import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, Search, Filter } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency, foodTypeColor } from '@/lib/utils'

interface MenuItem {
  id: string; name: string; description?: string; basePrice: number
  gstRate: number; foodType: string; isAvailable: boolean; isFeatured: boolean
  prepTimeMin?: number; categoryId?: string; categoryName?: string; imageUrl?: string
}

interface Category { id: string; name: string }

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  basePrice: z.coerce.number().min(0, 'Price must be >= 0'),
  gstRate: z.coerce.number().min(0).max(100),
  foodType: z.enum(['VEG', 'NON_VEG', 'VEGAN', 'EGG']),
  categoryId: z.string().optional(),
  prepTimeMin: z.coerce.number().optional(),
  isAvailable: z.boolean(),
  isFeatured: z.boolean(),
})
type FormData = z.infer<typeof schema>

const menuApi = {
  getItems: (branchId: string) =>
    api.get<{ data: MenuItem[] }>(`/branches/${branchId}/menu/items`).then(extractData),
  getCategories: (branchId: string) =>
    api.get<{ data: Category[] }>(`/branches/${branchId}/menu/categories`).then(extractData),
  createItem: (branchId: string, data: FormData) =>
    api.post<{ data: MenuItem }>(`/branches/${branchId}/menu/items`, data).then(extractData),
  updateItem: (branchId: string, id: string, data: FormData) =>
    api.put<{ data: MenuItem }>(`/branches/${branchId}/menu/items/${id}`, data).then(extractData),
  deleteItem: (branchId: string, id: string) =>
    api.delete(`/branches/${branchId}/menu/items/${id}`),
  toggleAvailability: (branchId: string, id: string, available: boolean) =>
    api.patch(`/branches/${branchId}/menu/items/${id}`, { isAvailable: available }),
}

export default function MenuPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<MenuItem | null>(null)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterType, setFilterType] = useState('')

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['menu-items', branchId],
    queryFn: () => menuApi.getItems(branchId),
    enabled: !!branchId,
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['menu-categories', branchId],
    queryFn: () => menuApi.getCategories(branchId),
    enabled: !!branchId,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { gstRate: 5, foodType: 'VEG', isAvailable: true, isFeatured: false },
  })

  const createMutation = useMutation({
    mutationFn: (data: FormData) => menuApi.createItem(branchId, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['menu-items'] }); setShowForm(false); reset(); toast.success('Menu item created') },
    onError: () => toast.error('Failed to create item'),
  })

  const updateMutation = useMutation({
    mutationFn: (data: FormData) => menuApi.updateItem(branchId, editing!.id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['menu-items'] }); setEditing(null); setShowForm(false); reset(); toast.success('Item updated') },
    onError: () => toast.error('Failed to update item'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => menuApi.deleteItem(branchId, id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['menu-items'] }); toast.success('Item deleted') },
    onError: () => toast.error('Failed to delete item'),
  })

  const openEdit = (item: MenuItem) => {
    setEditing(item)
    reset({
      name: item.name, description: item.description, basePrice: item.basePrice,
      gstRate: item.gstRate, foodType: item.foodType as FormData['foodType'],
      categoryId: item.categoryId, prepTimeMin: item.prepTimeMin,
      isAvailable: item.isAvailable, isFeatured: item.isFeatured,
    })
    setShowForm(true)
  }

  const filtered = items.filter(i =>
    (!search || i.name.toLowerCase().includes(search.toLowerCase())) &&
    (!filterCategory || i.categoryId === filterCategory) &&
    (!filterType || i.foodType === filterType)
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Menu Management</h1>
          <p className="text-sm text-muted-foreground">{items.length} items across {categories.length} categories</p>
        </div>
        <Button onClick={() => { setEditing(null); reset({ gstRate: 5, foodType: 'VEG', isAvailable: true, isFeatured: false }); setShowForm(true) }}>
          <Plus className="h-4 w-4 mr-2" /> Add Item
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search items..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="h-9 rounded-md border border-input bg-background px-3 text-sm" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="h-9 rounded-md border border-input bg-background px-3 text-sm" value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="">All Types</option>
          <option value="VEG">Veg</option>
          <option value="NON_VEG">Non-Veg</option>
          <option value="VEGAN">Vegan</option>
          <option value="EGG">Egg</option>
        </select>
      </div>

      {/* Form */}
      {showForm && (
        <Card>
          <CardHeader><CardTitle>{editing ? 'Edit Menu Item' : 'Add Menu Item'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(d => editing ? updateMutation.mutate(d) : createMutation.mutate(d))} className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1">
                <Label>Item Name *</Label>
                <Input {...register('name')} placeholder="e.g. Paneer Butter Masala" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="col-span-2 space-y-1">
                <Label>Description</Label>
                <Input {...register('description')} placeholder="Brief description..." />
              </div>
              <div className="space-y-1">
                <Label>Base Price (â‚¹) *</Label>
                <Input {...register('basePrice')} type="number" step="0.01" />
                {errors.basePrice && <p className="text-xs text-destructive">{errors.basePrice.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>GST Rate (%)</Label>
                <Input {...register('gstRate')} type="number" step="0.01" />
              </div>
              <div className="space-y-1">
                <Label>Food Type</Label>
                <select {...register('foodType')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="VEG">Veg</option>
                  <option value="NON_VEG">Non-Veg</option>
                  <option value="VEGAN">Vegan</option>
                  <option value="EGG">Egg</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Category</Label>
                <select {...register('categoryId')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">No Category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <Label>Prep Time (min)</Label>
                <Input {...register('prepTimeMin')} type="number" />
              </div>
              <div className="flex items-center gap-6 pt-4">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" {...register('isAvailable')} className="h-4 w-4" />
                  Available
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" {...register('isFeatured')} className="h-4 w-4" />
                  Featured
                </label>
              </div>
              <div className="col-span-2 flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditing(null) }}>Cancel</Button>
                <Button type="submit" loading={createMutation.isPending || updateMutation.isPending}>
                  {editing ? 'Update Item' : 'Create Item'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Items grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-48 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">No menu items found</p>
          <Button className="mt-4" onClick={() => setShowForm(true)}><Plus className="h-4 w-4 mr-2" />Add your first item</Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map(item => (
            <Card key={item.id} className="overflow-hidden group hover:shadow-medium transition-all">
              <div className="bg-muted h-32 flex items-center justify-center text-muted-foreground text-xs">
                {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" /> : 'No image'}
              </div>
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{item.name}</p>
                    {item.categoryName && <p className="text-xs text-muted-foreground">{item.categoryName}</p>}
                  </div>
                  <span className={`text-xs font-bold ${foodTypeColor(item.foodType)}`}>
                    {item.foodType === 'VEG' ? 'â—' : 'â—†'}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-base font-bold text-primary">{formatCurrency(item.basePrice)}</span>
                  <Badge variant={item.isAvailable ? 'success' : 'secondary'} className="text-[10px]">
                    {item.isAvailable ? 'Available' : 'Unavailable'}
                  </Badge>
                </div>
                <div className="mt-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="icon-sm" variant="outline" onClick={() => openEdit(item)}>
                    <Pencil className="h-3 w-3" />
                  </Button>
                  <Button size="icon-sm" variant="outline" className="text-destructive hover:bg-destructive/10"
                    onClick={() => { if (confirm('Delete this item?')) deleteMutation.mutate(item.id) }}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

