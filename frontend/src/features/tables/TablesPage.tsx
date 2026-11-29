import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface Table { id: string; tableNumber: string; capacity: number; floor?: string; status: string; isActive: boolean; posX?: number; posY?: number }

const schema = z.object({
  tableNumber: z.string().min(1, 'Required'),
  capacity: z.coerce.number().min(1, 'At least 1'),
  floor: z.string().optional(),
  posX: z.coerce.number().optional(),
  posY: z.coerce.number().optional(),
})
type FormData = z.infer<typeof schema>

const TABLE_COLORS: Record<string, string> = {
  AVAILABLE: 'bg-green-100 border-green-300 text-green-800 dark:bg-green-950/40 dark:border-green-700 dark:text-green-300',
  OCCUPIED: 'bg-orange-100 border-orange-300 text-orange-800 dark:bg-orange-950/40 dark:border-orange-700 dark:text-orange-300',
  RESERVED: 'bg-purple-100 border-purple-300 text-purple-800 dark:bg-purple-950/40 dark:border-purple-700 dark:text-purple-300',
  CLEANING: 'bg-gray-100 border-gray-300 text-gray-700 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300',
}

export default function TablesPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Table | null>(null)
  const [floorFilter, setFloorFilter] = useState('')

  const { data: tables = [], isLoading } = useQuery<Table[]>({
    queryKey: ['tables', branchId],
    queryFn: () => api.get<{ data: Table[] }>(`/branches/${branchId}/tables`).then(extractData),
    enabled: !!branchId,
    refetchInterval: 15000,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
  })

  const createMut = useMutation({
    mutationFn: (d: FormData) => api.post(`/branches/${branchId}/tables`, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tables'] }); setShowForm(false); reset(); toast.success('Table added') },
  })

  const updateMut = useMutation({
    mutationFn: (d: FormData) => api.put(`/branches/${branchId}/tables/${editing!.id}`, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tables'] }); setEditing(null); setShowForm(false); reset(); toast.success('Table updated') },
  })

  const updateStatusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.put(`/branches/${branchId}/tables/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tables'] }),
  })

  const floors = [...new Set(tables.map(t => t.floor).filter(Boolean))]
  const filtered = tables.filter(t => !floorFilter || t.floor === floorFilter)

  const stats = {
    available: tables.filter(t => t.status === 'AVAILABLE').length,
    occupied: tables.filter(t => t.status === 'OCCUPIED').length,
    reserved: tables.filter(t => t.status === 'RESERVED').length,
    cleaning: tables.filter(t => t.status === 'CLEANING').length,
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Table Management</h1>
          <div className="flex gap-3 mt-1 text-sm text-muted-foreground">
            <span className="text-green-600">{stats.available} available</span>
            <span className="text-orange-600">{stats.occupied} occupied</span>
            <span className="text-purple-600">{stats.reserved} reserved</span>
            <span className="text-gray-500">{stats.cleaning} cleaning</span>
          </div>
        </div>
        <Button onClick={() => { setEditing(null); reset(); setShowForm(true) }}>
          <Plus className="h-4 w-4 mr-2" />Add Table
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>{editing ? 'Edit Table' : 'Add Table'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(d => editing ? updateMut.mutate(d) : createMut.mutate(d))} className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label>Table Number *</Label>
                <Input {...register('tableNumber')} placeholder="e.g. T01" />
                {errors.tableNumber && <p className="text-xs text-destructive">{errors.tableNumber.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>Capacity *</Label>
                <Input {...register('capacity')} type="number" min="1" />
              </div>
              <div className="space-y-1">
                <Label>Floor/Section</Label>
                <Input {...register('floor')} placeholder="e.g. Ground, First" />
              </div>
              <div className="col-span-3 flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button type="submit" loading={createMut.isPending || updateMut.isPending}>
                  {editing ? 'Update' : 'Add Table'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Floor filter */}
      {floors.length > 0 && (
        <div className="flex gap-2">
          <button onClick={() => setFloorFilter('')} className={cn('rounded-full px-3 py-1 text-sm transition-colors', !floorFilter ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground')}>
            All Floors
          </button>
          {floors.map(f => (
            <button key={f} onClick={() => setFloorFilter(f!)} className={cn('rounded-full px-3 py-1 text-sm transition-colors', floorFilter === f ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground')}>
              {f}
            </button>
          ))}
        </div>
      )}

      {/* Table grid */}
      {isLoading ? (
        <div className="grid grid-cols-4 gap-4 md:grid-cols-6 lg:grid-cols-8">
          {Array.from({ length: 12 }).map((_, i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-4 md:grid-cols-6 lg:grid-cols-8">
          {filtered.map(table => (
            <div
              key={table.id}
              className={cn('rounded-xl border-2 p-3 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all hover:shadow-medium', TABLE_COLORS[table.status])}
            >
              <span className="text-lg font-bold">{table.tableNumber}</span>
              <span className="text-xs">{table.capacity} seats</span>
              <span className="text-[10px] font-medium uppercase">{table.status}</span>
              {/* Status cycle on click */}
              <div className="flex gap-1 mt-1" onClick={e => e.stopPropagation()}>
                {['AVAILABLE', 'OCCUPIED', 'RESERVED', 'CLEANING'].map(s => (
                  <button key={s} title={s}
                    className={cn('h-2 w-2 rounded-full border transition-all', table.status === s ? 'scale-125 border-current' : 'border-current/40 opacity-40')}
                    onClick={() => updateStatusMut.mutate({ id: table.id, status: s })}
                  />
                ))}
              </div>
              <Button size="icon-sm" variant="ghost" className="h-5 w-5 mt-0.5" onClick={() => { setEditing(table); reset({ tableNumber: table.tableNumber, capacity: table.capacity as any, floor: table.floor, posX: table.posX as any, posY: table.posY as any }); setShowForm(true) }}>
                <Pencil className="h-2.5 w-2.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
