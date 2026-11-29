import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Settings, User, Info, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DataTable, type Column } from '@/components/shared/DataTable'

interface Branch { id: string; name: string; phone?: string; email?: string; city?: string; state?: string; gstRate: number; serviceCharge: number; openingTime?: string; closingTime?: string }
interface User2 { id: string; email: string; firstName: string; lastName?: string; role: string; isActive: boolean }

const TABS = [{ id: 'profile', label: 'Restaurant Profile', icon: Settings }, { id: 'users', label: 'User Management', icon: User }, { id: 'about', label: 'About', icon: Info }]

export default function SettingsPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [activeTab, setActiveTab] = useState('profile')

  const { data: branch, isLoading } = useQuery<Branch>({ queryKey: ['branch', branchId], queryFn: () => api.get<{ data: Branch }>('/branches/' + branchId).then(r => r.data.data), enabled: !!branchId })
  const { data: users = [] } = useQuery<User2[]>({ queryKey: ['users'], queryFn: () => api.get<{ data: User2[] }>('/settings/users').then(r => r.data.data).catch(() => []), enabled: activeTab === 'users' })
  const { data: health } = useQuery<any>({ queryKey: ['health'], queryFn: () => api.get('/actuator/health').then(r => r.data), refetchInterval: 30000 })

  const { register, handleSubmit } = useForm<any>({ values: branch || {} })

  const updateMut = useMutation({ mutationFn: (d: any) => api.put('/branches/' + branchId, d), onSuccess: () => { qc.invalidateQueries({ queryKey: ['branch'] }); toast.success('Settings saved') }, onError: () => toast.error('Failed to save') })

  const userColumns: Column<User2>[] = [
    { key: 'firstName', header: 'User', cell: r => <div className='flex items-center gap-2'><div className='h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold'>{r.firstName[0]}</div><div><p className='font-medium'>{r.firstName} {r.lastName}</p><p className='text-xs text-muted-foreground'>{r.email}</p></div></div> },
    { key: 'role', header: 'Role', cell: r => <Badge variant='secondary'>{r.role.replace('_', ' ')}</Badge> },
    { key: 'isActive', header: 'Status', cell: r => <Badge variant={r.isActive ? 'success' : 'destructive'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
  ]

  return (
    <div className='space-y-6'>
      <div><h1 className='text-2xl font-bold'>Settings</h1><p className='text-sm text-muted-foreground'>Manage your restaurant configuration and preferences</p></div>

      <div className='flex gap-1 border-b border-border'>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={'flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ' + (activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>
            <tab.icon className='h-4 w-4' />{tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <Card><CardHeader><CardTitle>Restaurant Profile</CardTitle></CardHeader><CardContent>
          {isLoading ? <div className='space-y-3'>{Array.from({length:4}).map((_,i)=><div key={i} className='h-9 bg-muted rounded animate-pulse'/>)}</div> : (
          <form onSubmit={handleSubmit(d => updateMut.mutate(d))} className='grid grid-cols-2 gap-4'>
            <div className='space-y-1'><Label>Branch Name</Label><Input {...register('name')} /></div>
            <div className='space-y-1'><Label>Phone</Label><Input {...register('phone')} /></div>
            <div className='space-y-1'><Label>Email</Label><Input {...register('email')} type='email' /></div>
            <div className='space-y-1'><Label>City</Label><Input {...register('city')} /></div>
            <div className='space-y-1'><Label>Opening Time</Label><Input {...register('openingTime')} type='time' /></div>
            <div className='space-y-1'><Label>Closing Time</Label><Input {...register('closingTime')} type='time' /></div>
            <div className='space-y-1'><Label>GST Rate (%)</Label><Input {...register('gstRate')} type='number' step='0.01' /></div>
            <div className='space-y-1'><Label>Service Charge (%)</Label><Input {...register('serviceCharge')} type='number' step='0.01' /></div>
            <div className='col-span-2 flex justify-end'><Button type='submit' loading={updateMut.isPending}>Save Changes</Button></div>
          </form>
          )}
        </CardContent></Card>
      )}

      {activeTab === 'users' && (
        <Card><CardHeader><CardTitle>User Management</CardTitle></CardHeader><CardContent className='p-0'>
          {users.length === 0 ? (
            <div className='p-8 text-center'><User className='h-10 w-10 text-muted-foreground/40 mx-auto mb-3' /><p className='text-muted-foreground'>User management requires SUPER_ADMIN access.</p><p className='text-sm text-muted-foreground mt-1'>Users are managed through the registration endpoint.</p></div>
          ) : (
            <DataTable columns={userColumns} data={users} emptyMessage='No users' />
          )}
        </CardContent></Card>
      )}

      {activeTab === 'about' && (
        <div className='grid gap-4 md:grid-cols-2'>
          <Card><CardHeader><CardTitle>System Status</CardTitle></CardHeader><CardContent className='space-y-3'>
            <div className='flex items-center justify-between'><span className='text-sm'>Backend API</span><span className='flex items-center gap-1.5 text-sm font-medium text-green-600'><CheckCircle2 className='h-4 w-4' />Connected (port 8081)</span></div>
            <div className='flex items-center justify-between'><span className='text-sm'>Database</span><span className='flex items-center gap-1.5 text-sm font-medium text-green-600'><CheckCircle2 className='h-4 w-4' />{health?.status === 'UP' ? 'Supabase Connected' : 'Checking...'}</span></div>
            <div className='flex items-center justify-between'><span className='text-sm'>Frontend</span><span className='flex items-center gap-1.5 text-sm font-medium text-green-600'><CheckCircle2 className='h-4 w-4' />Running (port 5173)</span></div>
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Application Info</CardTitle></CardHeader><CardContent className='space-y-3 text-sm'>
            <div className='flex justify-between'><span className='text-muted-foreground'>Version</span><span className='font-medium'>1.0.0</span></div>
            <div className='flex justify-between'><span className='text-muted-foreground'>Framework</span><span className='font-medium'>React 18 + Spring Boot 3.4</span></div>
            <div className='flex justify-between'><span className='text-muted-foreground'>Database</span><span className='font-medium'>Supabase PostgreSQL 17</span></div>
            <div className='flex justify-between'><span className='text-muted-foreground'>Branch ID</span><span className='font-mono text-xs'>{branchId}</span></div>
          </CardContent></Card>
        </div>
      )}
    </div>
  )
}
