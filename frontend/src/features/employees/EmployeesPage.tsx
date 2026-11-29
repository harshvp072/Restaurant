import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { api, extractData } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { formatDate, formatCurrency } from '@/lib/utils'

interface Employee {
  id: string; firstName: string; lastName?: string; jobTitle: string
  phone?: string; email?: string; employmentType: string; employmentStatus: string
  joiningDate: string; basicSalary: number; departmentName?: string
}

const schema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  jobTitle: z.string().min(1, 'Required'),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT']),
  joiningDate: z.string().min(1, 'Required'),
  basicSalary: z.coerce.number().min(0),
  address: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
})
type FormData = z.infer<typeof schema>

export default function EmployeesPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [search, setSearch] = useState('')

  const { data: employees = [], isLoading } = useQuery<Employee[]>({
    queryKey: ['employees', branchId],
    queryFn: () => api.get<{ data: Employee[] }>(`/branches/${branchId}/employees`).then(extractData),
    enabled: !!branchId,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { employmentType: 'FULL_TIME', basicSalary: 0 },
  })

  const createMut = useMutation({
    mutationFn: (d: FormData) => api.post(`/branches/${branchId}/employees`, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employees'] }); setShowForm(false); reset(); toast.success('Employee added') },
    onError: () => toast.error('Failed to add employee'),
  })

  const updateMut = useMutation({
    mutationFn: (d: FormData) => api.put(`/branches/${branchId}/employees/${editing!.id}`, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employees'] }); setEditing(null); setShowForm(false); reset(); toast.success('Updated') },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/branches/${branchId}/employees/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employees'] }); toast.success('Employee removed') },
    onError: () => toast.error('Cannot delete'),
  })

  const openEdit = (emp: Employee) => {
    setEditing(emp)
    reset({
      firstName: emp.firstName, lastName: emp.lastName, phone: emp.phone, email: emp.email,
      jobTitle: emp.jobTitle, employmentType: emp.employmentType as FormData['employmentType'],
      joiningDate: emp.joiningDate?.split('T')[0], basicSalary: emp.basicSalary,
    })
    setShowForm(true)
  }

  const filtered = employees.filter(e =>
    !search || `${e.firstName} ${e.lastName}`.toLowerCase().includes(search.toLowerCase()) || (e.jobTitle || '').toLowerCase().includes(search.toLowerCase())
  )

  const columns: Column<Employee>[] = [
    {
      key: 'firstName', header: 'Employee',
      cell: r => (
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold">
            {r.firstName[0]}{r.lastName?.[0] ?? ''}
          </div>
          <div>
            <p className="font-medium">{r.firstName} {r.lastName}</p>
            <p className="text-xs text-muted-foreground">{r.departmentName || ''}</p>
          </div>
        </div>
      ),
    },
    { key: 'jobTitle', header: 'Role', cell: r => <span className="font-medium">{r.jobTitle}</span> },
    { key: 'phone', header: 'Phone', cell: r => r.phone || 'â€”' },
    { key: 'employmentType', header: 'Type', cell: r => <Badge variant="secondary" className="text-[10px]">{r.employmentType.replace('_', ' ')}</Badge> },
    { key: 'joiningDate', header: 'Joining Date', cell: r => formatDate(r.joiningDate) },
    { key: 'basicSalary', header: 'Salary', cell: r => <span className="font-semibold">{formatCurrency(r.basicSalary)}</span> },
    {
      key: 'employmentStatus', header: 'Status',
      cell: r => <Badge variant={r.employmentStatus === 'ACTIVE' ? 'success' : 'secondary'}>{r.employmentStatus}</Badge>,
    },
    {
      key: 'id', header: 'Actions', headerClassName: 'text-right',
      cell: r => (
        <div className="flex gap-1 justify-end">
          <Button size="icon-sm" variant="outline" onClick={() => openEdit(r)}><Pencil className="h-3 w-3" /></Button>
          <Button size="icon-sm" variant="outline" className="text-destructive"
            onClick={() => { if (confirm('Remove employee?')) deleteMut.mutate(r.id) }}>
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Employees</h1>
          <p className="text-sm text-muted-foreground">{employees.filter(e => e.employmentStatus === 'ACTIVE').length} active employees</p>
        </div>
        <Button onClick={() => { setEditing(null); reset({ employmentType: 'FULL_TIME', basicSalary: 0 }); setShowForm(true) }}>
          <Plus className="h-4 w-4 mr-2" />Add Employee
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>{editing ? 'Edit Employee' : 'Add Employee'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(d => editing ? updateMut.mutate(d) : createMut.mutate(d))} className="grid grid-cols-2 gap-4">
              <div className="space-y-1"><Label>First Name *</Label><Input {...register('firstName')} />{errors.firstName && <p className="text-xs text-destructive">{errors.firstName.message}</p>}</div>
              <div className="space-y-1"><Label>Last Name</Label><Input {...register('lastName')} /></div>
              <div className="space-y-1"><Label>Phone</Label><Input {...register('phone')} /></div>
              <div className="space-y-1"><Label>Email</Label><Input {...register('email')} type="email" /></div>
              <div className="space-y-1"><Label>Job Title *</Label><Input {...register('jobTitle')} placeholder="e.g. Head Chef" />{errors.jobTitle && <p className="text-xs text-destructive">{errors.jobTitle.message}</p>}</div>
              <div className="space-y-1">
                <Label>Employment Type</Label>
                <select {...register('employmentType')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="FULL_TIME">Full Time</option>
                  <option value="PART_TIME">Part Time</option>
                  <option value="CONTRACT">Contract</option>
                </select>
              </div>
              <div className="space-y-1"><Label>Joining Date *</Label><Input {...register('joiningDate')} type="date" /></div>
              <div className="space-y-1"><Label>Basic Salary (â‚¹/month)</Label><Input {...register('basicSalary')} type="number" /></div>
              <div className="space-y-1"><Label>Emergency Contact Name</Label><Input {...register('emergencyContactName')} /></div>
              <div className="space-y-1"><Label>Emergency Contact Phone</Label><Input {...register('emergencyContactPhone')} /></div>
              <div className="col-span-2 flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditing(null) }}>Cancel</Button>
                <Button type="submit" loading={createMut.isPending || updateMut.isPending}>{editing ? 'Update' : 'Add Employee'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input className="pl-8" placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <DataTable columns={columns} data={filtered} loading={isLoading} emptyMessage="No employees found" />
    </div>
  )
}

