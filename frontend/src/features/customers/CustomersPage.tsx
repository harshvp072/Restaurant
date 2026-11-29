import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Search, UserCircle, TrendingUp, Star } from 'lucide-react'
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
import { formatCurrency, formatDate } from '@/lib/utils'

interface Customer { id: string; name: string; phone?: string; email?: string; totalOrders: number; totalSpent: number; membershipLevel: string; loyaltyPoints: number; dateOfBirth?: string }

const MEMBERSHIP_VARIANT: Record<string, any> = { STANDARD: 'secondary', SILVER: 'info', GOLD: 'warning', PLATINUM: 'purple' }

const schema = z.object({ name: z.string().min(1, 'Name required'), phone: z.string().optional(), email: z.string().optional(), address: z.string().optional(), notes: z.string().optional() })
type FormData = z.infer<typeof schema>

export default function CustomersPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [search, setSearch] = useState('')

  const { data: customers = [], isLoading } = useQuery<Customer[]>({ queryKey: ['customers', branchId], queryFn: () => api.get<{ data: Customer[] }>('/branches/' + branchId + '/customers').then(extractData), enabled: !!branchId })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) as any })

  const createMut = useMutation({ mutationFn: (d: FormData) => api.post('/branches/' + branchId + '/customers', d), onSuccess: () => { qc.invalidateQueries({ queryKey: ['customers'] }); setShowForm(false); reset(); toast.success('Customer added') }, onError: () => toast.error('Failed') })
  const updateMut = useMutation({ mutationFn: (d: FormData) => api.put('/branches/' + branchId + '/customers/' + editing?.id, d), onSuccess: () => { qc.invalidateQueries({ queryKey: ['customers'] }); setEditing(null); setShowForm(false); reset(); toast.success('Updated') } })

  const openEdit = (c: Customer) => { setEditing(c); reset({ name: c.name, phone: c.phone, email: c.email }); setShowForm(true) }
  const totalRevenue = customers.reduce((s, c) => s + c.totalSpent, 0)
  const vipCount = customers.filter(c => ['GOLD', 'PLATINUM'].includes(c.membershipLevel)).length
  const avgSpend = customers.length > 0 ? totalRevenue / customers.length : 0
  const filtered = customers.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()) || (c.phone || '').includes(search))

  const columns: Column<Customer>[] = [
    { key: 'name', header: 'Customer', cell: r => <div className='flex items-center gap-2'><div className='h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold'>{r.name[0]}</div><div><p className='font-medium'>{r.name}</p>{r.email && <p className='text-xs text-muted-foreground'>{r.email}</p>}</div></div> },
    { key: 'phone', header: 'Phone', cell: r => r.phone || '—' },
    { key: 'totalOrders', header: 'Orders', cell: r => <span className='font-medium'>{r.totalOrders}</span> },
    { key: 'totalSpent', header: 'Total Spent', cell: r => <span className='font-semibold text-primary'>{formatCurrency(r.totalSpent)}</span> },
    { key: 'membershipLevel', header: 'Membership', cell: r => <Badge variant={MEMBERSHIP_VARIANT[r.membershipLevel] || 'secondary'}>{r.membershipLevel}</Badge> },
    { key: 'loyaltyPoints', header: 'Points', cell: r => <span className='flex items-center gap-1'><Star className='h-3 w-3 text-yellow-500' />{r.loyaltyPoints}</span> },
    { key: 'id', header: '', headerClassName: 'text-right', cell: r => <div className='flex gap-1 justify-end'><Button size='icon-sm' variant='outline' onClick={() => openEdit(r)}><Pencil className='h-3 w-3' /></Button></div> },
  ]

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div><h1 className='text-2xl font-bold'>Customer Management</h1><p className='text-sm text-muted-foreground'>{customers.length} registered customers</p></div>
        <Button onClick={() => { setEditing(null); reset(); setShowForm(true) }}><Plus className='h-4 w-4 mr-2' />Add Customer</Button>
      </div>
      <div className='grid gap-4 md:grid-cols-4'>
        <MetricCard title='Total Customers' value={customers.length} icon={UserCircle} iconBg='bg-blue-100' iconColor='text-blue-700' loading={isLoading} />
        <MetricCard title='VIP Customers' value={vipCount} icon={Star} iconBg='bg-yellow-100' iconColor='text-yellow-700' loading={isLoading} />
        <MetricCard title='Total Revenue' value={formatCurrency(totalRevenue)} icon={TrendingUp} iconBg='bg-green-100' iconColor='text-green-700' loading={isLoading} />
        <MetricCard title='Avg. Customer Spend' value={formatCurrency(avgSpend)} icon={TrendingUp} iconBg='bg-purple-100' iconColor='text-purple-700' loading={isLoading} />
      </div>
      {showForm && (
        <Card><CardHeader><CardTitle>{editing ? 'Edit Customer' : 'Add Customer'}</CardTitle></CardHeader><CardContent>
          <form onSubmit={handleSubmit(d => editing ? updateMut.mutate(d) : createMut.mutate(d))} className='grid grid-cols-2 gap-4'>
            <div className='space-y-1'><Label>Name *</Label><Input {...register('name')} />{errors.name && <p className='text-xs text-destructive'>{errors.name.message}</p>}</div>
            <div className='space-y-1'><Label>Phone</Label><Input {...register('phone')} /></div>
            <div className='space-y-1'><Label>Email</Label><Input {...register('email')} type='email' /></div>
            <div className='space-y-1'><Label>Address</Label><Input {...register('address')} /></div>
            <div className='col-span-2 space-y-1'><Label>Notes</Label><Input {...register('notes')} /></div>
            <div className='col-span-2 flex gap-3 justify-end'><Button type='button' variant='outline' onClick={() => { setShowForm(false); setEditing(null) }}>Cancel</Button><Button type='submit' loading={createMut.isPending || updateMut.isPending}>{editing ? 'Update' : 'Add Customer'}</Button></div>
          </form>
        </CardContent></Card>
      )}
      <div className='relative max-w-sm'><Search className='absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground' /><Input className='pl-8' placeholder='Search by name or phone...' value={search} onChange={e => setSearch(e.target.value)} /></div>
      <DataTable columns={columns} data={filtered} loading={isLoading} emptyMessage='No customers yet. Add customers to track their order history and loyalty.' />
    </div>
  )
}
