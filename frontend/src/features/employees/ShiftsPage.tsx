import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Trash2, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable, type Column } from '@/components/shared/DataTable'

interface Shift { id: string; name: string; startTime: string; endTime: string }

const schema = z.object({ name: z.string().min(1, 'Required'), startTime: z.string().min(1), endTime: z.string().min(1) })
type FormData = z.infer<typeof schema>

export default function ShiftsPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)

  const { data: shifts = [], isLoading } = useQuery<Shift[]>({ queryKey: ['shifts', branchId], queryFn: () => api.get<{ data: Shift[] }>('/branches/' + branchId + '/shifts').then(extractData), enabled: !!branchId })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) as any })

  const createMut = useMutation({ mutationFn: (d: FormData) => api.post('/branches/' + branchId + '/shifts', d), onSuccess: () => { qc.invalidateQueries({ queryKey: ['shifts'] }); setShowForm(false); reset(); toast.success('Shift created') }, onError: () => toast.error('Failed') })
  const deleteMut = useMutation({ mutationFn: (id: string) => api.delete('/branches/' + branchId + '/shifts/' + id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['shifts'] }); toast.success('Deleted') } })

  const columns: Column<Shift>[] = [
    { key: 'name', header: 'Shift Name', cell: r => <div className='flex items-center gap-2'><Clock className='h-4 w-4 text-primary' /><span className='font-semibold'>{r.name}</span></div> },
    { key: 'startTime', header: 'Start Time', cell: r => <span className='font-mono text-sm text-green-600'>{r.startTime}</span> },
    { key: 'endTime', header: 'End Time', cell: r => <span className='font-mono text-sm text-orange-600'>{r.endTime}</span> },
    { key: 'id', header: '', headerClassName: 'text-right', cell: r => <div className='flex justify-end'><Button size='icon-sm' variant='outline' className='text-destructive' onClick={() => { if (confirm('Delete shift?')) deleteMut.mutate(r.id) }}><Trash2 className='h-3 w-3' /></Button></div> },
  ]

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div><h1 className='text-2xl font-bold'>Shift Scheduling</h1><p className='text-sm text-muted-foreground'>{shifts.length} shifts defined</p></div>
        <Button onClick={() => { reset(); setShowForm(true) }}><Plus className='h-4 w-4 mr-2' />Add Shift</Button>
      </div>
      {showForm && (
        <Card><CardHeader><CardTitle>New Shift</CardTitle></CardHeader><CardContent>
          <form onSubmit={handleSubmit(d => createMut.mutate(d))} className='grid grid-cols-3 gap-4'>
            <div className='space-y-1'><Label>Shift Name *</Label><Input {...register('name')} placeholder='e.g. Morning Shift' />{errors.name && <p className='text-xs text-destructive'>{errors.name.message}</p>}</div>
            <div className='space-y-1'><Label>Start Time *</Label><Input {...register('startTime')} type='time' /></div>
            <div className='space-y-1'><Label>End Time *</Label><Input {...register('endTime')} type='time' /></div>
            <div className='col-span-3 flex gap-3 justify-end'><Button type='button' variant='outline' onClick={() => setShowForm(false)}>Cancel</Button><Button type='submit' loading={createMut.isPending}>Create Shift</Button></div>
          </form>
        </CardContent></Card>
      )}
      <DataTable columns={columns} data={shifts} loading={isLoading} emptyMessage='No shifts defined. Create shifts to schedule employees.' />
    </div>
  )
}
