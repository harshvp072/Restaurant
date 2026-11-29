import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, Search, Building2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { MetricCard } from '@/components/shared/MetricCard'
import { formatCurrency } from '@/lib/utils'

interface Supplier { id: string; name: string; contactPerson?: string; phone?: string; email?: string; address?: string; gstin?: string; paymentTerms?: string; outstandingBalance: number; isActive: boolean }

const schema = z.object({ name: z.string().min(1), contactPerson: z.string().optional(), phone: z.string().optional(), email: z.string().optional(), address: z.string().optional(), gstin: z.string().optional(), paymentTerms: z.string().optional() })
type FormData = z.infer<typeof schema>

export default function SuppliersPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Supplier | null>(null)
  const [search, setSearch] = useState('')

  const { data: suppliers = [], isLoading } = useQuery<Supplier[]>({ queryKey: ['suppliers', branchId], queryFn: () => api.get<{ data: Supplier[] }>('/branches/' + branchId + '/suppliers').then(extractData), enabled: !!branchId })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) as any })

  const createMut = useMutation({ mutationFn: (d: FormData) => api.post('/branches/' + branchId + '/suppliers', d), onSuccess: () => { qc.invalidateQueries({ queryKey: ['suppliers'] }); setShowForm(false); reset(); toast.success('Supplier added') }, onError: () => toast.error('Failed') })
  const updateMut = useMutation({ mutationFn: (d: FormData) => api.put('/branches/' + branchId + '/suppliers/' + editing?.id, d), onSuccess: () => { qc.invalidateQueries({ queryKey: ['suppliers'] }); setEditing(null); setShowForm(false); reset(); toast.success('Updated') } })
  const deleteMut = useMutation({ mutationFn: (id: string) => api.delete('/branches/' + branchId + '/suppliers/' + id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['suppliers'] }); toast.success('Deleted') }, onError: () => toast.error('Cannot delete — may have purchase orders') })

  const openEdit = (s: Supplier) => { setEditing(s); reset({ name: s.name, contactPerson: s.contactPerson, phone: s.phone, email: s.email, address: s.address, gstin: s.gstin, paymentTerms: s.paymentTerms }); setShowForm(true) }
  const totalOutstanding = suppliers.reduce((sum, s) => sum + (s.outstandingBalance || 0), 0)
  const filtered = suppliers.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()))

  const columns: Column<Supplier>[] = [
    { key: 'name', header: 'Supplier', cell: r => <div><p className='font-medium'>{r.name}</p>{r.contactPerson && <p className='text-xs text-muted-foreground'>{r.contactPerson}</p>}</div> },
    { key: 'phone', header: 'Phone', cell: r => r.phone || '—' },
    { key: 'email', header: 'Email', cell: r => r.email || '—' },
    { key: 'gstin', header: 'GSTIN', cell: r => r.gstin || '—' },
    { key: 'paymentTerms', header: 'Payment Terms', cell: r => r.paymentTerms || '—' },
    { key: 'outstandingBalance', header: 'Outstanding', cell: r => <span className={r.outstandingBalance > 0 ? 'font-semibold text-orange-600' : 'text-muted-foreground'}>{formatCurrency(r.outstandingBalance)}</span> },
    { key: 'isActive', header: 'Status', cell: r => <Badge variant={r.isActive ? 'success' : 'secondary'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
    { key: 'id', header: '', headerClassName: 'text-right', cell: r => <div className='flex gap-1 justify-end'><Button size='icon-sm' variant='outline' onClick={() => openEdit(r)}><Pencil className='h-3 w-3' /></Button><Button size='icon-sm' variant='outline' className='text-destructive' onClick={() => { if (confirm('Delete?')) deleteMut.mutate(r.id) }}><Trash2 className='h-3 w-3' /></Button></div> },
  ]

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div><h1 className='text-2xl font-bold'>Suppliers</h1><p className='text-sm text-muted-foreground'>{suppliers.length} suppliers · Outstanding: <span className='font-semibold text-orange-600'>{formatCurrency(totalOutstanding)}</span></p></div>
        <Button onClick={() => { setEditing(null); reset(); setShowForm(true) }}><Plus className='h-4 w-4 mr-2' />Add Supplier</Button>
      </div>
      <div className='grid gap-4 md:grid-cols-3'>
        <MetricCard title='Total Suppliers' value={suppliers.length} icon={Building2} iconBg='bg-blue-100' iconColor='text-blue-700' loading={isLoading} />
        <MetricCard title='Active Suppliers' value={suppliers.filter(s => s.isActive).length} icon={Building2} iconBg='bg-green-100' iconColor='text-green-700' loading={isLoading} />
        <MetricCard title='Total Outstanding' value={formatCurrency(totalOutstanding)} icon={Building2} iconBg='bg-orange-100' iconColor='text-orange-700' loading={isLoading} />
      </div>
      {showForm && (
        <Card><CardHeader><CardTitle>{editing ? 'Edit Supplier' : 'Add Supplier'}</CardTitle></CardHeader>
        <CardContent><form onSubmit={handleSubmit(d => editing ? updateMut.mutate(d) : createMut.mutate(d))} className='grid grid-cols-2 gap-4'>
          <div className='space-y-1'><Label>Name *</Label><Input {...register('name')} />{errors.name && <p className='text-xs text-destructive'>{errors.name.message}</p>}</div>
          <div className='space-y-1'><Label>Contact Person</Label><Input {...register('contactPerson')} /></div>
          <div className='space-y-1'><Label>Phone</Label><Input {...register('phone')} /></div>
          <div className='space-y-1'><Label>Email</Label><Input {...register('email')} type='email' /></div>
          <div className='space-y-1'><Label>GSTIN</Label><Input {...register('gstin')} /></div>
          <div className='space-y-1'><Label>Payment Terms</Label><Input {...register('paymentTerms')} placeholder='e.g. Net 30 days' /></div>
          <div className='col-span-2 space-y-1'><Label>Address</Label><Input {...register('address')} /></div>
          <div className='col-span-2 flex gap-3 justify-end'><Button type='button' variant='outline' onClick={() => { setShowForm(false); setEditing(null) }}>Cancel</Button><Button type='submit' loading={createMut.isPending || updateMut.isPending}>{editing ? 'Update' : 'Add Supplier'}</Button></div>
        </form></CardContent></Card>
      )}
      <div className='relative max-w-sm'><Search className='absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground' /><Input className='pl-8' placeholder='Search suppliers...' value={search} onChange={e => setSearch(e.target.value)} /></div>
      <DataTable columns={columns} data={filtered} loading={isLoading} emptyMessage='No suppliers yet. Add your first supplier to start tracking purchases.' />
    </div>
  )
}
