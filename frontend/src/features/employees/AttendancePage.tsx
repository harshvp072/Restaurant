import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Users, CheckCircle2, XCircle, Clock, Calendar } from 'lucide-react'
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

interface AttendanceRecord { id: string; employeeName: string; attendanceDate: string; checkIn?: string; checkOut?: string; status: string; overtimeHours: number; notes?: string }
interface Employee { id: string; firstName: string; lastName?: string }

const STATUS_VARIANT: Record<string, any> = { PRESENT: 'success', ABSENT: 'destructive', HALF_DAY: 'warning', LEAVE: 'info' }

export default function AttendancePage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [showCheckIn, setShowCheckIn] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState('')

  const { data: attendance = [], isLoading } = useQuery<AttendanceRecord[]>({ queryKey: ['attendance', branchId, date], queryFn: () => api.get<{ data: AttendanceRecord[] }>('/branches/' + branchId + '/attendance?date=' + date).then(extractData), enabled: !!branchId })
  const { data: employees = [] } = useQuery<Employee[]>({ queryKey: ['employees', branchId], queryFn: () => api.get<{ data: Employee[] }>('/branches/' + branchId + '/employees').then(extractData), enabled: !!branchId })

  const checkInMut = useMutation({ mutationFn: (empId: string) => api.post('/branches/' + branchId + '/attendance/check-in', { employeeId: empId }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance'] }); setShowCheckIn(false); setSelectedEmployee(''); toast.success('Checked in') }, onError: () => toast.error('Failed to check in') })
  const checkOutMut = useMutation({ mutationFn: (empId: string) => api.post('/branches/' + branchId + '/attendance/check-out', { employeeId: empId }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance'] }); toast.success('Checked out') } })

  const present = attendance.filter(a => a.status === 'PRESENT').length
  const absent = attendance.filter(a => a.status === 'ABSENT').length
  const onLeave = attendance.filter(a => a.status === 'LEAVE').length
  const halfDay = attendance.filter(a => a.status === 'HALF_DAY').length

  const formatTime = (ts?: string) => ts ? new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'
  const hoursWorked = (rec: AttendanceRecord) => { if (!rec.checkIn || !rec.checkOut) return '—'; const h = (new Date(rec.checkOut).getTime() - new Date(rec.checkIn).getTime()) / 3600000; return h.toFixed(1) + 'h' }

  const columns: Column<AttendanceRecord>[] = [
    { key: 'employeeName', header: 'Employee', cell: r => <div className='flex items-center gap-2'><div className='h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold'>{r.employeeName[0]}</div><span className='font-medium'>{r.employeeName}</span></div> },
    { key: 'checkIn', header: 'Check In', cell: r => <span className='text-green-600 font-medium'>{formatTime(r.checkIn)}</span> },
    { key: 'checkOut', header: 'Check Out', cell: r => <span className='text-orange-600 font-medium'>{formatTime(r.checkOut)}</span> },
    { key: 'status', header: 'Status', cell: r => <Badge variant={STATUS_VARIANT[r.status] || 'secondary'}>{r.status.replace('_', ' ')}</Badge> },
    { key: 'overtimeHours', header: 'Hours Worked', cell: r => hoursWorked(r) },
    { key: 'overtimeHours', header: 'Overtime', cell: r => r.overtimeHours > 0 ? <span className='text-orange-600'>{r.overtimeHours}h</span> : '—' },
    { key: 'notes', header: 'Notes', cell: r => r.notes || '—' },
  ]

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div><h1 className='text-2xl font-bold'>Attendance</h1><p className='text-sm text-muted-foreground'>Track daily employee attendance and timings</p></div>
        <div className='flex gap-2'>
          <Input type='date' value={date} onChange={e => setDate(e.target.value)} className='w-40' />
          <Button onClick={() => setShowCheckIn(true)}><CheckCircle2 className='h-4 w-4 mr-2' />Check In</Button>
        </div>
      </div>
      <div className='grid gap-4 md:grid-cols-4'>
        <MetricCard title='Present' value={present} icon={CheckCircle2} iconBg='bg-green-100' iconColor='text-green-700' loading={isLoading} />
        <MetricCard title='Absent' value={absent} icon={XCircle} iconBg='bg-red-100' iconColor='text-red-700' loading={isLoading} />
        <MetricCard title='Half Day' value={halfDay} icon={Clock} iconBg='bg-yellow-100' iconColor='text-yellow-700' loading={isLoading} />
        <MetricCard title='On Leave' value={onLeave} icon={Calendar} iconBg='bg-blue-100' iconColor='text-blue-700' loading={isLoading} />
      </div>
      {showCheckIn && (
        <Card className='border-primary'><CardHeader><CardTitle>Mark Attendance</CardTitle></CardHeader><CardContent>
          <div className='flex gap-3 items-end'>
            <div className='space-y-1 flex-1'><Label>Select Employee</Label><select value={selectedEmployee} onChange={e => setSelectedEmployee(e.target.value)} className='h-9 w-full rounded-md border border-input bg-background px-3 text-sm'><option value=''>Select employee...</option>{employees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>)}</select></div>
            <Button variant='success' onClick={() => { if (selectedEmployee) checkInMut.mutate(selectedEmployee) }} loading={checkInMut.isPending}>Check In</Button>
            <Button variant='warning' onClick={() => { if (selectedEmployee) checkOutMut.mutate(selectedEmployee) }} loading={checkOutMut.isPending}>Check Out</Button>
            <Button variant='outline' onClick={() => setShowCheckIn(false)}>Cancel</Button>
          </div>
        </CardContent></Card>
      )}
      {attendance.length === 0 && !isLoading ? (
        <div className='rounded-xl border border-dashed border-border p-12 text-center'>
          <Clock className='h-10 w-10 text-muted-foreground/40 mx-auto mb-3' />
          <p className='font-medium text-muted-foreground'>No attendance records for {formatDate(date)}</p>
          <p className='text-sm text-muted-foreground mt-1'>Use the Check In button to mark attendance</p>
        </div>
      ) : (
        <DataTable columns={columns} data={attendance} loading={isLoading} emptyMessage='No attendance records for this date.' />
      )}
    </div>
  )
}
