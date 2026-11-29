import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Calendar, Clock, Users, ChevronRight } from 'lucide-react'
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
import { formatDate } from '@/lib/utils'

interface Reservation { id: string; customerName: string; customerPhone?: string; partySize: number; reservationDate: string; reservationTime: string; tableNumber?: string; status: string; specialRequests?: string }
interface Table { id: string; tableNumber: string; capacity: number }

const STATUS_VARIANT: Record<string, any> = { PENDING: 'warning', CONFIRMED: 'info', SEATED: 'success', COMPLETED: 'secondary', CANCELLED: 'destructive', NO_SHOW: 'destructive' }

const schema = z.object({ customerName: z.string().min(1, 'Required'), customerPhone: z.string().optional(), partySize: z.coerce.number().min(1), reservationDate: z.string().min(1), reservationTime: z.string().min(1), tableId: z.string().optional(), specialRequests: z.string().optional() })
type FormData = z.infer<typeof schema>

export default function ReservationsPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0])

  const { data: reservations = [], isLoading } = useQuery<Reservation[]>({ queryKey: ['reservations', branchId, dateFilter], queryFn: () => api.get<{ data: Reservation[] }>('/branches/' + branchId + '/reservations').then(extractData), enabled: !!branchId })
  const { data: tables = [] } = useQuery<Table[]>({ queryKey: ['tables', branchId], queryFn: () => api.get<{ data: Table[] }>('/branches/' + branchId + '/tables').then(extractData), enabled: !!branchId })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) as any, defaultValues: { reservationDate: new Date().toISOString().split('T')[0] } })

  const createMut = useMutation({ mutationFn: (d: FormData) => api.post('/branches/' + branchId + '/reservations', d), onSuccess: () => { qc.invalidateQueries({ queryKey: ['reservations'] }); setShowForm(false); reset(); toast.success('Reservation created') }, onError: () => toast.error('Failed') })
  const updateStatusMut = useMutation({ mutationFn: ({ id, status }: { id: string; status: string }) => api.put('/branches/' + branchId + '/reservations/' + id + '/status', { status }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['reservations'] }); toast.success('Status updated') } })

  const today = reservations.filter(r => r.reservationDate === dateFilter)
  const pending = reservations.filter(r => r.status === 'PENDING').length
  const confirmed = reservations.filter(r => r.status === 'CONFIRMED').length
  const totalGuests = reservations.filter(r => ['CONFIRMED','SEATED'].includes(r.status)).reduce((s, r) => s + r.partySize, 0)

  const columns: Column<Reservation>[] = [
    { key: 'customerName', header: 'Guest', cell: r => <div><p className='font-medium'>{r.customerName}</p>{r.customerPhone && <p className='text-xs text-muted-foreground'>{r.customerPhone}</p>}</div> },
    { key: 'reservationDate', header: 'Date', cell: r => formatDate(r.reservationDate) },
    { key: 'reservationTime', header: 'Time', cell: r => <span className='font-mono'>{r.reservationTime}</span> },
    { key: 'partySize', header: 'Guests', cell: r => <span className='flex items-center gap-1'><Users className='h-3.5 w-3.5' />{r.partySize}</span> },
    { key: 'tableNumber', header: 'Table', cell: r => r.tableNumber ? 'Table ' + r.tableNumber : '—' },
    { key: 'status', header: 'Status', cell: r => <Badge variant={STATUS_VARIANT[r.status] || 'secondary'}>{r.status}</Badge> },
    { key: 'specialRequests', header: 'Special Requests', cell: r => r.specialRequests || '—' },
    { key: 'id', header: '', headerClassName: 'text-right', cell: r => (
      <div className='flex gap-1 justify-end'>
        {r.status === 'PENDING' && <Button size='sm' variant='outline' className='h-7 text-xs text-blue-600' onClick={() => updateStatusMut.mutate({ id: r.id, status: 'CONFIRMED' })}>Confirm</Button>}
        {r.status === 'CONFIRMED' && <Button size='sm' variant='outline' className='h-7 text-xs text-green-600' onClick={() => updateStatusMut.mutate({ id: r.id, status: 'SEATED' })}>Seat</Button>}
        {['PENDING','CONFIRMED'].includes(r.status) && <Button size='sm' variant='outline' className='h-7 text-xs text-destructive' onClick={() => updateStatusMut.mutate({ id: r.id, status: 'CANCELLED' })}>Cancel</Button>}
      </div>
    ) },
  ]

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div><h1 className='text-2xl font-bold'>Reservations</h1><p className='text-sm text-muted-foreground'>{reservations.length} total reservations</p></div>
        <Button onClick={() => { reset({ reservationDate: new Date().toISOString().split('T')[0] }); setShowForm(true) }}><Plus className='h-4 w-4 mr-2' />New Reservation</Button>
      </div>
      <div className='grid gap-4 md:grid-cols-3'>
        <MetricCard title='Pending Confirmation' value={pending} icon={Clock} iconBg='bg-yellow-100' iconColor='text-yellow-700' loading={isLoading} />
        <MetricCard title='Confirmed Today' value={confirmed} icon={Calendar} iconBg='bg-blue-100' iconColor='text-blue-700' loading={isLoading} />
        <MetricCard title='Expected Guests' value={totalGuests} icon={Users} iconBg='bg-green-100' iconColor='text-green-700' loading={isLoading} />
      </div>
      {showForm && (
        <Card><CardHeader><CardTitle>New Reservation</CardTitle></CardHeader><CardContent>
          <form onSubmit={handleSubmit(d => createMut.mutate(d))} className='grid grid-cols-2 gap-4'>
            <div className='space-y-1'><Label>Customer Name *</Label><Input {...register('customerName')} />{errors.customerName && <p className='text-xs text-destructive'>{errors.customerName.message}</p>}</div>
            <div className='space-y-1'><Label>Phone</Label><Input {...register('customerPhone')} /></div>
            <div className='space-y-1'><Label>Date *</Label><Input {...register('reservationDate')} type='date' /></div>
            <div className='space-y-1'><Label>Time *</Label><Input {...register('reservationTime')} type='time' /></div>
            <div className='space-y-1'><Label>Party Size *</Label><Input {...register('partySize')} type='number' min='1' /></div>
            <div className='space-y-1'><Label>Table</Label><select {...register('tableId')} className='h-9 w-full rounded-md border border-input bg-background px-3 text-sm'><option value=''>Auto assign</option>{tables.map(t => <option key={t.id} value={t.id}>Table {t.tableNumber} ({t.capacity} seats)</option>)}</select></div>
            <div className='col-span-2 space-y-1'><Label>Special Requests</Label><Input {...register('specialRequests')} placeholder='e.g. Birthday, window seat, vegetarian...' /></div>
            <div className='col-span-2 flex gap-3 justify-end'><Button type='button' variant='outline' onClick={() => setShowForm(false)}>Cancel</Button><Button type='submit' loading={createMut.isPending}>Create Reservation</Button></div>
          </form>
        </CardContent></Card>
      )}
      <div className='flex items-center gap-3'>
        <Label>Filter by date:</Label>
        <Input type='date' value={dateFilter} onChange={e => setDateFilter(e.target.value)} className='w-40' />
        <Button variant='outline' size='sm' onClick={() => setDateFilter('')}>Show All</Button>
      </div>
      <DataTable columns={columns} data={reservations} loading={isLoading} emptyMessage='No reservations yet. Create your first reservation above.' />
    </div>
  )
}
