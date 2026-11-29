import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp, Calculator, Copy } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'

interface RecipeIngredient {
  id?: string; ingredientId: string; ingredientName?: string; quantity: number; unit: string
  costContribution?: number
}

interface Recipe {
  id: string; name: string; category?: string; servingSize: number; servingUnit: string
  prepTimeMin?: number; cookTimeMin?: number; instructions?: string; menuItemId?: string; menuItemName?: string
  isActive: boolean; ingredients: RecipeIngredient[]
  totalCost?: number; costPerServing?: number; sellingPrice?: number; grossProfit?: number; foodCostPct?: number
}

interface Ingredient { id: string; name: string; baseUnit: string }
interface MenuItem { id: string; name: string }

const ingredientSchema = z.object({
  ingredientId: z.string().min(1, 'Select ingredient'),
  quantity: z.coerce.number().min(0.001, 'Must be > 0'),
  unit: z.string().min(1, 'Unit required'),
})

const schema = z.object({
  name: z.string().min(1, 'Name required'),
  category: z.string().optional(),
  servingSize: z.coerce.number().min(0.001),
  servingUnit: z.string().min(1),
  prepTimeMin: z.coerce.number().optional(),
  cookTimeMin: z.coerce.number().optional(),
  instructions: z.string().optional(),
  menuItemId: z.string().optional(),
  ingredients: z.array(ingredientSchema),
})
type FormData = z.infer<typeof schema>

const recipeApi = {
  getAll: (branchId: string) =>
    api.get<{ data: Recipe[] }>(`/branches/${branchId}/recipes`).then(extractData),
  create: (branchId: string, data: FormData) =>
    api.post<{ data: Recipe }>(`/branches/${branchId}/recipes`, data).then(extractData),
  update: (branchId: string, id: string, data: FormData) =>
    api.put<{ data: Recipe }>(`/branches/${branchId}/recipes/${id}`, data).then(extractData),
  delete: (branchId: string, id: string) =>
    api.delete(`/branches/${branchId}/recipes/${id}`),
  getCost: (branchId: string, id: string) =>
    api.get<{ data: Recipe }>(`/branches/${branchId}/recipes/${id}/cost`).then(extractData),
  duplicate: (branchId: string, id: string) =>
    api.post<{ data: Recipe }>(`/branches/${branchId}/recipes/${id}/duplicate`).then(extractData),
}

const UNITS = ['g', 'kg', 'ml', 'L', 'pcs', 'pkt', 'tsp', 'tbsp']

export default function RecipesPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Recipe | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [costData, setCostData] = useState<Record<string, Recipe>>({})

  const { data: recipes = [], isLoading } = useQuery({
    queryKey: ['recipes', branchId],
    queryFn: () => recipeApi.getAll(branchId),
    enabled: !!branchId,
  })

  const { data: ingredients = [] } = useQuery<Ingredient[]>({
    queryKey: ['ingredients-list', branchId],
    queryFn: () => api.get<{ data: Ingredient[] }>(`/branches/${branchId}/ingredients`).then(extractData),
    enabled: !!branchId,
  })

  const { data: menuItems = [] } = useQuery<MenuItem[]>({
    queryKey: ['menu-items-list', branchId],
    queryFn: () => api.get<{ data: MenuItem[] }>(`/branches/${branchId}/menu/items`).then(extractData),
    enabled: !!branchId,
  })

  const { register, handleSubmit, control, reset, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { servingSize: 1, servingUnit: 'plate', ingredients: [{ ingredientId: '', quantity: 0, unit: 'g' }] },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'ingredients' })

  const createMutation = useMutation({
    mutationFn: (data: FormData) => recipeApi.create(branchId, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recipes'] }); setShowForm(false); reset(); toast.success('Recipe created') },
    onError: () => toast.error('Failed to create recipe'),
  })

  const updateMutation = useMutation({
    mutationFn: (data: FormData) => recipeApi.update(branchId, editing!.id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recipes'] }); setEditing(null); setShowForm(false); reset(); toast.success('Recipe updated') },
    onError: () => toast.error('Failed to update'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => recipeApi.delete(branchId, id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recipes'] }); toast.success('Recipe deleted') },
  })

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => recipeApi.duplicate(branchId, id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recipes'] }); toast.success('Recipe duplicated') },
  })

  const loadCost = async (recipeId: string) => {
    try {
      const data = await recipeApi.getCost(branchId, recipeId)
      setCostData(prev => ({ ...prev, [recipeId]: data }))
    } catch {}
  }

  const openEdit = (r: Recipe) => {
    setEditing(r)
    reset({
      name: r.name, category: r.category, servingSize: r.servingSize as any, servingUnit: r.servingUnit,
      prepTimeMin: r.prepTimeMin as any, cookTimeMin: r.cookTimeMin as any, instructions: r.instructions,
      menuItemId: r.menuItemId,
      ingredients: r.ingredients.map(i => ({ ingredientId: i.ingredientId, quantity: i.quantity, unit: i.unit })),
    })
    setShowForm(true)
  }

  const toggleExpand = (id: string) => {
    const next = expanded === id ? null : id
    setExpanded(next)
    if (next && !costData[next]) loadCost(next)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Recipe Management</h1>
          <p className="text-sm text-muted-foreground">{recipes.length} recipes with ingredient-level costing</p>
        </div>
        <Button onClick={() => {
          setEditing(null)
          reset({ servingSize: 1, servingUnit: 'plate', ingredients: [{ ingredientId: '', quantity: 0, unit: 'g' }] })
          setShowForm(true)
        }}>
          <Plus className="h-4 w-4 mr-2" />New Recipe
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editing ? 'Edit Recipe' : 'New Recipe'}</CardTitle>
            <CardDescription>Define ingredients to auto-calculate cost and deduct inventory on orders</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(d => editing ? updateMutation.mutate(d) : createMutation.mutate(d))} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Recipe Name *</Label>
                  <Input {...register('name')} placeholder="e.g. Paneer Butter Masala" />
                  {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                </div>
                <div className="space-y-1">
                  <Label>Linked Menu Item</Label>
                  <select {...register('menuItemId')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                    <option value="">None</option>
                    {menuItems.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Input {...register('category')} placeholder="e.g. Main Course" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label>Serving Size</Label>
                    <Input {...register('servingSize')} type="number" step="0.001" />
                  </div>
                  <div className="space-y-1">
                    <Label>Unit</Label>
                    <Input {...register('servingUnit')} placeholder="plate" />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Prep Time (min)</Label>
                  <Input {...register('prepTimeMin')} type="number" />
                </div>
                <div className="space-y-1">
                  <Label>Cook Time (min)</Label>
                  <Input {...register('cookTimeMin')} type="number" />
                </div>
                <div className="col-span-2 space-y-1">
                  <Label>Instructions</Label>
                  <textarea {...register('instructions')} rows={3}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    placeholder="Step-by-step preparation instructions..." />
                </div>
              </div>

              {/* Ingredients table */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-base">Ingredients</Label>
                  <Button type="button" size="sm" variant="outline"
                    onClick={() => append({ ingredientId: '', quantity: 0, unit: 'g' })}>
                    <Plus className="h-3 w-3 mr-1" />Add Ingredient
                  </Button>
                </div>
                <div className="rounded-lg border border-border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Ingredient</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground w-32">Quantity</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground w-28">Unit</th>
                        <th className="px-3 py-2 w-10" />
                      </tr>
                    </thead>
                    <tbody>
                      {fields.map((field, i) => (
                        <tr key={field.id} className="border-t border-border">
                          <td className="px-3 py-2">
                            <select {...register(`ingredients.${i}.ingredientId`)}
                              className="w-full h-8 rounded border border-input bg-background px-2 text-sm">
                              <option value="">Select ingredient</option>
                              {ingredients.map(ing => <option key={ing.id} value={ing.id}>{ing.name}</option>)}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <Input {...register(`ingredients.${i}.quantity`)} type="number" step="0.001" className="h-8" />
                          </td>
                          <td className="px-3 py-2">
                            <select {...register(`ingredients.${i}.unit`)}
                              className="w-full h-8 rounded border border-input bg-background px-2 text-sm">
                              {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <Button type="button" size="icon-sm" variant="ghost"
                              className="text-destructive" onClick={() => remove(i)}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {fields.length === 0 && (
                    <div className="px-4 py-6 text-center text-sm text-muted-foreground">
                      No ingredients added yet
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditing(null) }}>Cancel</Button>
                <Button type="submit" loading={createMutation.isPending || updateMutation.isPending}>
                  {editing ? 'Update Recipe' : 'Create Recipe'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)
        ) : recipes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-12 text-center">
            <p className="text-muted-foreground">No recipes yet. Create your first recipe to enable automatic inventory deduction.</p>
          </div>
        ) : (
          recipes.map(recipe => {
            const cost = costData[recipe.id]
            const isOpen = expanded === recipe.id
            return (
              <Card key={recipe.id} className="overflow-hidden">
                <div className="flex items-center gap-4 p-4 cursor-pointer" onClick={() => toggleExpand(recipe.id)}>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{recipe.name}</p>
                      {recipe.menuItemName && (
                        <Badge variant="info" className="text-[10px]">→ {recipe.menuItemName}</Badge>
                      )}
                      {recipe.category && (
                        <Badge variant="secondary" className="text-[10px]">{recipe.category}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {recipe.ingredients.length} ingredients · {recipe.servingSize} {recipe.servingUnit}
                      {recipe.prepTimeMin && ` · ${recipe.prepTimeMin}min prep`}
                    </p>
                  </div>
                  {cost && (
                    <div className="hidden md:flex items-center gap-6 text-sm">
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Cost/Serving</p>
                        <p className="font-semibold text-orange-600">{formatCurrency(cost.costPerServing ?? 0)}</p>
                      </div>
                      {cost.sellingPrice && (
                        <div className="text-center">
                          <p className="text-xs text-muted-foreground">Selling Price</p>
                          <p className="font-semibold">{formatCurrency(cost.sellingPrice)}</p>
                        </div>
                      )}
                      {cost.grossProfit !== undefined && (
                        <div className="text-center">
                          <p className="text-xs text-muted-foreground">Gross Profit</p>
                          <p className={`font-semibold ${cost.grossProfit >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                            {formatCurrency(cost.grossProfit)}
                          </p>
                        </div>
                      )}
                      {cost.foodCostPct !== undefined && (
                        <div className="text-center">
                          <p className="text-xs text-muted-foreground">Food Cost %</p>
                          <p className={`font-semibold ${cost.foodCostPct > 35 ? 'text-orange-600' : 'text-green-600'}`}>
                            {cost.foodCostPct.toFixed(1)}%
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                    <Button size="icon-sm" variant="ghost" title="Calculate cost"
                      onClick={() => loadCost(recipe.id)}>
                      <Calculator className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon-sm" variant="ghost" title="Duplicate"
                      onClick={() => duplicateMutation.mutate(recipe.id)}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon-sm" variant="ghost" onClick={() => openEdit(recipe)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon-sm" variant="ghost" className="text-destructive"
                      onClick={() => { if (confirm('Delete recipe?')) deleteMutation.mutate(recipe.id) }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    {isOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-border bg-muted/20 p-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Ingredients</p>
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-xs text-muted-foreground">
                              <th className="text-left pb-1">Ingredient</th>
                              <th className="text-right pb-1">Qty</th>
                              <th className="text-right pb-1">Unit</th>
                              {cost && <th className="text-right pb-1">Cost</th>}
                            </tr>
                          </thead>
                          <tbody>
                            {recipe.ingredients.map((ing, i) => (
                              <tr key={i} className="border-t border-border/50">
                                <td className="py-1">{ing.ingredientName || ing.ingredientId}</td>
                                <td className="py-1 text-right">{ing.quantity}</td>
                                <td className="py-1 text-right">{ing.unit}</td>
                                {cost && (
                                  <td className="py-1 text-right text-orange-600">
                                    {ing.costContribution != null ? formatCurrency(ing.costContribution) : '-'}
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {recipe.instructions && (
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Instructions</p>
                          <p className="text-sm text-muted-foreground whitespace-pre-line">{recipe.instructions}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
