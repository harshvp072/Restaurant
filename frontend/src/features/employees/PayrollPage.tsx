import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, CreditCard, FileText } from 'lucide-react'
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

interface PayrollRecord { id: string; employeeName?: string; payPeriodStart: string; payPeriodEnd: string; basicSalary: number; overtimePay: number; allowances: number; deductions: number; grossPay: number; netPay: number; status: string; paidAt?: string }

const STATUS_VARIANT: Record<string, any> = { DRAFT: 'secondary', APPROVED: 'info', PAID: 'success' }

const schema = z.object({ payPeriodStart: z.string().min(1, 'Required'), payPeriodEnd: z.string().min(1, 'Required') })
type FormData = z.infer<typeof schema>

export default function PayrollPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)

  const { data: payroll = [], isLoading } = useQuery<PayrollRecord[]>({ queryKey: ['payroll', branchId], queryFn: () => api.get<{ data: PayrollRecord[] }>('/branches/' + branchId + '/payroll').then(extractData), enabled: !!branchId })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) as any })

  const processMut = useMutation({ mutationFn: (d: FormData) => api.post('/branches/' + branchId + '/payroll/process', d), onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll'] }); setShowForm(false); reset(); toast.success('Payroll processed') }, onError: () => toast.error('Failed to process payroll') })

  const totalNetPay = payroll.filter(p => p.status === 'PAID').reduce((s, p) => s + p.netPay, 0)
  const totalGrossPay = payroll.filter(p => p.status !== 'DRAFT').reduce((s, p) => s + p.grossPay, 0)
  const pendingCount = payroll.filter(p => p.status === 'DRAFT').length

  const columns: Column<PayrollRecord>[] = [
    { key: 'employeeName', header: 'Employee', cell: r => <span className='font-medium'>{r.employeeName || 'Unknown'}</span> },
    { key: 'payPeriodStart', header: 'Pay Period', cell: r => formatDate(r.payPeriodStart) + ' – ' + formatDate(r.payPeriodEnd) },
    { key: 'basicSalary', header: 'Basic Salary', cell: r => formatCurrency(r.basicSalary) },
    { key: 'overtimePay', header: 'Overtime', cell: r => r.overtimePay > 0 ? <span className='text-orange-600'>{formatCurrency(r.overtimePay)}</span> : '-' },
    { key: 'deductions', header: 'Deductions', cell: r => r.deductions > 0 ? <span className='text-red-600'>-{formatCurrency(r.deductions)}</span> : '-' },
    { key: 'grossPay', header: 'Gross Pay', cell: r => formatCurrency(r.grossPay) },
    { key: 'netPay', header: 'Net Pay', cell: r => <span className='font-bold text-primary'>{formatCurrency(r.netPay)}</span> },
    { key: 'status', header: 'Status', cell: r => <Badge variant={STATUS_VARIANT[r.status] || 'secondary'}>{r.status}</Badge> },
    { key: 'paidAt', header: 'Paid On', cell: r => r.paidAt ? formatDate(r.paidAt) : '-' },
  ]

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div><h1 className='text-2xl font-bold'>Payroll</h1><p className='text-sm text-muted-foreground'>{payroll.length} payroll records</p></div>
        <Button onClick={() => { reset(); setShowForm(true) }}><Plus className='h-4 w-4 mr-2' />Process Payroll</Button>
      </div>
      <div className='grid gap-4 md:grid-cols-3'>
        <MetricCard title='Total Paid (All Time)' value={formatCurrency(totalNetPay)} icon={CreditCard} iconBg='bg-green-100' iconColor='text-green-700' loading={isLoading} />
        <MetricCard title='Total Gross Pay' value={formatCurrency(totalGrossPay)} icon={FileText} iconBg='bg-blue-100' iconColor='text-blue-700' loading={isLoading} />
        <MetricCard title='Pending Payrolls' value={pendingCount} icon={CreditCard} iconBg='bg-yellow-100' iconColor='text-yellow-700' loading={isLoading} />
      </div>
      {showForm && (
        <Card className='border-primary'><CardHeader><CardTitle>Process Payroll for Period</CardTitle></CardHeader><CardContent>
          <p className='text-sm text-muted-foreground mb-4'>This will generate payroll records for all active employees based on their salary, attendance, and overtime for the selected period.</p>
          <form onSubmit={handleSubmit(d => processMut.mutate(d))} className='grid grid-cols-2 gap-4'>
            <div className='space-y-1'><Label>Period Start *</Label><Input {...register('payPeriodStart')} type='date' />{errors.payPeriodStart && <p className='text-xs text-destructive'>{errors.payPeriodStart.message}</p>}</div>
            <div className='space-y-1'><Label>Period End *</Label><Input {...register('payPeriodEnd')} type='date' />{errors.payPeriodEnd && <p className='text-xs text-destructive'>{errors.payPeriodEnd.message}</p>}</div>
            <div className='col-span-2 flex gap-3 justify-end'><Button type='button' variant='outline' onClick={() => setShowForm(false)}>Cancel</Button><Button type='submit' loading={processMut.isPending}>Process Payroll</Button></div>
          </form>
        </CardContent></Card>
      )}
      {payroll.length === 0 && !isLoading ? (
        <div className='rounded-xl border border-dashed border-border p-12 text-center'>
          <CreditCard className='h-10 w-10 text-muted-foreground/40 mx-auto mb-3' />
          <p className='font-medium text-muted-foreground'>No payroll records yet</p>
          <p className='text-sm text-muted-foreground mt-1'>Process payroll for a period to generate salary records for all employees</p>
          <Button className='mt-4' onClick={() => setShowForm(true)}><Plus className='h-4 w-4 mr-2' />Process First Payroll</Button>
        </div>
      ) : (
        <DataTable columns={columns} data={payroll} loading={isLoading} emptyMessage='No payroll records.' />
      )}
    </div>
  )
}
