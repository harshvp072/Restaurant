import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, GripVertical } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface Category {
  id: string; name: string; description?: string; sortOrder: number; isActive: boolean; itemCount?: number
}

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  sortOrder: z.coerce.number().min(0),
  isActive: z.boolean(),
})
type FormData = z.infer<typeof schema>

const catApi = {
  getAll: (branchId: string) =>
    api.get<{ data: Category[] }>(`/branches/${branchId}/menu/categories`).then(extractData),
  create: (branchId: string, data: FormData) =>
    api.post<{ data: Category }>(`/branches/${branchId}/menu/categories`, data).then(extractData),
  update: (branchId: string, id: string, data: FormData) =>
    api.put<{ data: Category }>(`/branches/${branchId}/menu/categories/${id}`, data).then(extractData),
  delete: (branchId: string, id: string) =>
    api.delete(`/branches/${branchId}/menu/categories/${id}`),
}

export default function MenuCategoriesPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['menu-categories', branchId],
    queryFn: () => catApi.getAll(branchId),
    enabled: !!branchId,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { sortOrder: 0, isActive: true },
  })

  const createMutation = useMutation({
    mutationFn: (data: FormData) => catApi.create(branchId, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['menu-categories'] }); setShowForm(false); reset(); toast.success('Category created') },
    onError: () => toast.error('Failed to create category'),
  })

  const updateMutation = useMutation({
    mutationFn: (data: FormData) => catApi.update(branchId, editing!.id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['menu-categories'] }); setEditing(null); setShowForm(false); reset(); toast.success('Category updated') },
    onError: () => toast.error('Failed to update'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => catApi.delete(branchId, id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['menu-categories'] }); toast.success('Category deleted') },
    onError: () => toast.error('Cannot delete â€” category may have items'),
  })

  const openEdit = (cat: Category) => {
    setEditing(cat)
    reset({ name: cat.name, description: cat.description, sortOrder: cat.sortOrder as any, isActive: cat.isActive })
    setShowForm(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Menu Categories</h1>
          <p className="text-sm text-muted-foreground">{categories.length} categories</p>
        </div>
        <Button onClick={() => { setEditing(null); reset({ sortOrder: categories.length, isActive: true }); setShowForm(true) }}>
          <Plus className="h-4 w-4 mr-2" />Add Category
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>{editing ? 'Edit Category' : 'New Category'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(d => editing ? updateMutation.mutate(d) : createMutation.mutate(d))} className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Name *</Label>
                <Input {...register('name')} placeholder="e.g. Main Course" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>Sort Order</Label>
                <Input {...register('sortOrder')} type="number" min="0" />
              </div>
              <div className="col-span-2 space-y-1">
                <Label>Description</Label>
                <Input {...register('description')} placeholder="Optional description" />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" {...register('isActive')} id="catActive" className="h-4 w-4" />
                <label htmlFor="catActive" className="text-sm">Active</label>
              </div>
              <div className="col-span-2 flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditing(null) }}>Cancel</Button>
                <Button type="submit" loading={createMutation.isPending || updateMutation.isPending}>
                  {editing ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)
        ) : categories.length === 0 ? (
          <div className="col-span-3 rounded-xl border border-dashed border-border p-12 text-center">
            <p className="text-muted-foreground">No categories yet</p>
          </div>
        ) : (
          categories.map(cat => (
            <Card key={cat.id} className="group hover:shadow-medium transition-all">
              <CardContent className="p-4 flex items-center gap-3">
                <GripVertical className="h-4 w-4 text-muted-foreground/40 cursor-grab" />
                <div className="flex-1">
                  <p className="font-semibold">{cat.name}</p>
                  {cat.description && <p className="text-xs text-muted-foreground">{cat.description}</p>}
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant={cat.isActive ? 'success' : 'secondary'} className="text-[10px]">
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    {cat.itemCount !== undefined && (
                      <span className="text-xs text-muted-foreground">{cat.itemCount} items</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="icon-sm" variant="outline" onClick={() => openEdit(cat)}>
                    <Pencil className="h-3 w-3" />
                  </Button>
                  <Button size="icon-sm" variant="outline" className="text-destructive hover:bg-destructive/10"
                    onClick={() => { if (confirm('Delete category?')) deleteMutation.mutate(cat.id) }}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}


