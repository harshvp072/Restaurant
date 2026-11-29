import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Trash2, Search, Truck, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { formatCurrency, formatDate } from '@/lib/utils'

interface PO { id: string; poNumber: string; supplierName?: string; status: string; orderDate: string; totalAmount: number; paidAmount: number }
interface Supplier { id: string; name: string }
interface Ingredient { id: string; name: string; baseUnit: string }

const itemSchema = z.object({ ingredientId: z.string().min(1), orderedQuantity: z.coerce.number().min(0.001), unit: z.string().min(1), unitPrice: z.coerce.number().min(0), gstRate: z.coerce.number().min(0) })
const schema = z.object({ supplierId: z.string().min(1, 'Select supplier'), orderDate: z.string().min(1), expectedDate: z.string().optional(), notes: z.string().optional(), items: z.array(itemSchema).min(1, 'Add at least one item') })
type FormData = z.infer<typeof schema>

const STATUS_VARIANT: Record<string, any> = { DRAFT: 'secondary', ORDERED: 'info', PARTIAL: 'warning', RECEIVED: 'success', CANCELLED: 'destructive' }

export default function PurchaseOrdersPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')

  const { data: pos = [], isLoading } = useQuery<PO[]>({ queryKey: ['purchase-orders', branchId], queryFn: () => api.get<{ data: PO[] }>('/branches/' + branchId + '/purchase-orders').then(extractData), enabled: !!branchId })
  const { data: suppliers = [] } = useQuery<Supplier[]>({ queryKey: ['suppliers', branchId], queryFn: () => api.get<{ data: Supplier[] }>('/branches/' + branchId + '/suppliers').then(extractData), enabled: !!branchId })
  const { data: ingredients = [] } = useQuery<Ingredient[]>({ queryKey: ['ingredients-list', branchId], queryFn: () => api.get<{ data: Ingredient[] }>('/branches/' + branchId + '/ingredients').then(extractData), enabled: !!branchId })

  const { register: register_, handleSubmit, control, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) as any, defaultValues: { items: [{ ingredientId: '', orderedQuantity: 0, unit: 'kg', unitPrice: 0, gstRate: 0 }] } })
  const register = register_ as any
  const { fields, append, remove } = useFieldArray({ control, name: 'items' })

  const createMut = useMutation({ mutationFn: (d: FormData) => api.post('/branches/' + branchId + '/purchase-orders', d), onSuccess: () => { qc.invalidateQueries({ queryKey: ['purchase-orders'] }); setShowForm(false); reset(); toast.success('Purchase order created') }, onError: () => toast.error('Failed to create PO') })
  const receiveMut = useMutation({ mutationFn: (id: string) => api.post('/branches/' + branchId + '/purchase-orders/' + id + '/receive', {}), onSuccess: () => { qc.invalidateQueries({ queryKey: ['purchase-orders'] }); toast.success('Goods received — inventory updated') }, onError: () => toast.error('Failed to receive') })

  const filtered = pos.filter(p => !search || p.poNumber.includes(search) || (p.supplierName || '').toLowerCase().includes(search.toLowerCase()))
  const totalValue = pos.reduce((s, p) => s + p.totalAmount, 0)
  const pending = pos.filter(p => ['ORDERED', 'PARTIAL'].includes(p.status)).length

  const columns: Column<PO>[] = [
    { key: 'poNumber', header: 'PO Number', cell: r => <span className='font-mono font-semibold'>#{r.poNumber}</span> },
    { key: 'supplierName', header: 'Supplier', cell: r => r.supplierName || '—' },
    { key: 'orderDate', header: 'Order Date', cell: r => formatDate(r.orderDate) },
    { key: 'totalAmount', header: 'Total', cell: r => <span className='font-semibold'>{formatCurrency(r.totalAmount)}</span> },
    { key: 'paidAmount', header: 'Paid', cell: r => formatCurrency(r.paidAmount) },
    { key: 'status', header: 'Status', cell: r => <Badge variant={STATUS_VARIANT[r.status] || 'secondary'}>{r.status}</Badge> },
    { key: 'id', header: '', headerClassName: 'text-right', cell: r => (
      <div className='flex gap-1 justify-end'>
        {['ORDERED', 'PARTIAL'].includes(r.status) && <Button size='sm' variant='success' className='h-7 text-xs' onClick={() => { if (confirm('Mark goods as received? This will update inventory.')) receiveMut.mutate(r.id) }}><CheckCircle className='h-3 w-3 mr-1' />Receive</Button>}
      </div>
    ) },
  ]

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div><h1 className='text-2xl font-bold'>Purchase Orders</h1><p className='text-sm text-muted-foreground'>{pos.length} orders · {pending} pending receipt · Total: {formatCurrency(totalValue)}</p></div>
        <Button onClick={() => { reset({ items: [{ ingredientId: '', orderedQuantity: 0, unit: 'kg', unitPrice: 0, gstRate: 0 }] }); setShowForm(true) }}><Plus className='h-4 w-4 mr-2' />New PO</Button>
      </div>
      {showForm && (
        <Card><CardHeader><CardTitle>Create Purchase Order</CardTitle></CardHeader><CardContent>
          <form onSubmit={handleSubmit(d => createMut.mutate(d))} className='space-y-4'>
            <div className='grid grid-cols-3 gap-4'>
              <div className='space-y-1'><Label>Supplier *</Label><select {...register('supplierId')} className='h-9 w-full rounded-md border border-input bg-background px-3 text-sm'><option value=''>Select...</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>{errors.supplierId && <p className='text-xs text-destructive'>{errors.supplierId.message}</p>}</div>
              <div className='space-y-1'><Label>Order Date *</Label><Input {...register('orderDate')} type='date' defaultValue={new Date().toISOString().split('T')[0]} /></div>
              <div className='space-y-1'><Label>Expected Date</Label><Input {...register('expectedDate')} type='date' /></div>
            </div>
            <div>
              <div className='flex items-center justify-between mb-2'><Label className='text-base'>Items</Label><Button type='button' size='sm' variant='outline' onClick={() => append({ ingredientId: '', orderedQuantity: 0, unit: 'kg', unitPrice: 0, gstRate: 0 })}><Plus className='h-3 w-3 mr-1' />Add Item</Button></div>
              <div className='rounded-lg border border-border overflow-hidden'>
                <table className='w-full text-sm'>
                  <thead className='bg-muted/50'><tr><th className='px-3 py-2 text-left text-xs font-semibold text-muted-foreground'>Ingredient</th><th className='px-3 py-2 text-left text-xs font-semibold text-muted-foreground w-24'>Qty</th><th className='px-3 py-2 text-left text-xs font-semibold text-muted-foreground w-20'>Unit</th><th className='px-3 py-2 text-left text-xs font-semibold text-muted-foreground w-28'>Unit Price</th><th className='px-3 py-2 text-left text-xs font-semibold text-muted-foreground w-20'>GST%</th><th className='px-3 py-2 w-10'></th></tr></thead>
                  <tbody>{fields.map((f, i) => (
                    <tr key={f.id} className='border-t border-border'>
                      <td className='px-3 py-2'><select {...register('items.' + i + '.ingredientId')} className='w-full h-8 rounded border border-input bg-background px-2 text-sm'><option value=''>Select</option>{ingredients.map(ing => <option key={ing.id} value={ing.id}>{ing.name}</option>)}</select></td>
                      <td className='px-3 py-2'><Input {...register('items.' + i + '.orderedQuantity')} type='number' step='0.001' className='h-8' /></td>
                      <td className='px-3 py-2'><select {...register('items.' + i + '.unit')} className='w-full h-8 rounded border border-input bg-background px-2 text-sm'>{['kg','g','L','ml','pcs','pkt'].map(u => <option key={u} value={u}>{u}</option>)}</select></td>
                      <td className='px-3 py-2'><Input {...register('items.' + i + '.unitPrice')} type='number' step='0.01' className='h-8' /></td>
                      <td className='px-3 py-2'><Input {...register('items.' + i + '.gstRate')} type='number' step='0.01' className='h-8' /></td>
                      <td className='px-3 py-2'><Button type='button' size='icon-sm' variant='ghost' className='text-destructive' onClick={() => remove(i)}><Trash2 className='h-3 w-3' /></Button></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
            <div className='space-y-1'><Label>Notes</Label><Input {...register('notes')} /></div>
            <div className='flex gap-3 justify-end'><Button type='button' variant='outline' onClick={() => setShowForm(false)}>Cancel</Button><Button type='submit' loading={createMut.isPending}>Create PO</Button></div>
          </form>
        </CardContent></Card>
      )}
      <div className='relative max-w-sm'><Search className='absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground' /><Input className='pl-8' placeholder='Search PO number or supplier...' value={search} onChange={e => setSearch(e.target.value)} /></div>
      <DataTable columns={columns} data={filtered} loading={isLoading} emptyMessage='No purchase orders yet.' />
    </div>
  )
}
