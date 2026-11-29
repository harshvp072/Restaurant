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
import { DataTable, type Column } from '@/components/shared/DataTable'
import { formatCurrency, formatDate } from '@/lib/utils'

interface Expense {
  id: string; title: string; amount: number; categoryName?: string
  expenseDate: string; paymentMethod?: string; isRecurring: boolean; notes?: string
}
interface ExpenseCategory { id: string; name: string }

const schema = z.object({
  title: z.string().min(1, 'Required'),
  amount: z.coerce.number().min(0.01, 'Must be > 0'),
  categoryId: z.string().optional(),
  expenseDate: z.string().min(1, 'Required'),
  paymentMethod: z.string().optional(),
  isRecurring: z.boolean(),
  recurrenceType: z.string().optional(),
  notes: z.string().optional(),
})
type FormData = z.infer<typeof schema>

export default function ExpensesPage() {
  const { user } = useAuthStore()
  const branchId = user?.branchId ?? ''
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [search, setSearch] = useState('')

  const { data: expenses = [], isLoading } = useQuery<Expense[]>({
    queryKey: ['expenses', branchId],
    queryFn: () => api.get<{ data: Expense[] }>(`/branches/${branchId}/expenses`).then(extractData),
    enabled: !!branchId,
  })

  const { data: categories = [] } = useQuery<ExpenseCategory[]>({
    queryKey: ['expense-categories', branchId],
    queryFn: () => api.get<{ data: ExpenseCategory[] }>(`/branches/${branchId}/expense-categories`).then(extractData),
    enabled: !!branchId,
  })

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { isRecurring: false, expenseDate: new Date().toISOString().split('T')[0] },
  })

  const isRecurring = watch('isRecurring')

  const createMut = useMutation({
    mutationFn: (d: FormData) => api.post(`/branches/${branchId}/expenses`, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expenses'] }); setShowForm(false); reset(); toast.success('Expense recorded') },
    onError: () => toast.error('Failed to record expense'),
  })

  const updateMut = useMutation({
    mutationFn: (d: FormData) => api.put(`/branches/${branchId}/expenses/${editing!.id}`, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expenses'] }); setEditing(null); setShowForm(false); reset(); toast.success('Updated') },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/branches/${branchId}/expenses/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expenses'] }); toast.success('Deleted') },
  })

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0)
  const filtered = expenses.filter(e => !search || e.title.toLowerCase().includes(search.toLowerCase()))

  const columns: Column<Expense>[] = [
    { key: 'expenseDate', header: 'Date', cell: r => formatDate(r.expenseDate) },
    { key: 'title', header: 'Title', cell: r => <span className="font-medium">{r.title}</span> },
    { key: 'categoryName', header: 'Category', cell: r => r.categoryName || '—' },
    { key: 'amount', header: 'Amount', cell: r => <span className="font-semibold text-red-600">{formatCurrency(r.amount)}</span> },
    { key: 'paymentMethod', header: 'Payment', cell: r => r.paymentMethod || '—' },
    { key: 'isRecurring', header: 'Recurring', cell: r => r.isRecurring ? '✓' : '—' },
    { key: 'notes', header: 'Notes', cell: r => r.notes || '—' },
    {
      key: 'id', header: '', headerClassName: 'text-right',
      cell: r => (
        <div className="flex gap-1 justify-end">
          <Button size="icon-sm" variant="outline" onClick={() => { setEditing(r); reset({ title: r.title, amount: r.amount, categoryId: undefined, expenseDate: r.expenseDate, paymentMethod: r.paymentMethod, isRecurring: r.isRecurring, notes: r.notes }); setShowForm(true) }}>
            <Pencil className="h-3 w-3" />
          </Button>
          <Button size="icon-sm" variant="outline" className="text-destructive" onClick={() => { if (confirm('Delete?')) deleteMut.mutate(r.id) }}>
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
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="text-sm text-muted-foreground">Total: <span className="font-semibold text-red-600">{formatCurrency(totalExpenses)}</span></p>
        </div>
        <Button onClick={() => { setEditing(null); reset({ isRecurring: false, expenseDate: new Date().toISOString().split('T')[0] }); setShowForm(true) }}>
          <Plus className="h-4 w-4 mr-2" />Add Expense
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>{editing ? 'Edit Expense' : 'Record Expense'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(d => editing ? updateMut.mutate(d) : createMut.mutate(d))} className="grid grid-cols-2 gap-4">
              <div className="space-y-1"><Label>Title *</Label><Input {...register('title')} placeholder="e.g. Monthly Rent" />{errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}</div>
              <div className="space-y-1"><Label>Amount (₹) *</Label><Input {...register('amount')} type="number" step="0.01" />{errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}</div>
              <div className="space-y-1">
                <Label>Category</Label>
                <select {...register('categoryId')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">None</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1"><Label>Date *</Label><Input {...register('expenseDate')} type="date" /></div>
              <div className="space-y-1">
                <Label>Payment Method</Label>
                <select {...register('paymentMethod')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">None</option>
                  {['CASH','BANK_TRANSFER','CARD','UPI','CHEQUE'].map(m => <option key={m} value={m}>{m.replace('_',' ')}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2 pt-5">
                <input type="checkbox" {...register('isRecurring')} id="recurring" className="h-4 w-4" />
                <label htmlFor="recurring" className="text-sm">Recurring expense</label>
              </div>
              {isRecurring && (
                <div className="space-y-1">
                  <Label>Recurrence</Label>
                  <select {...register('recurrenceType')} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                    {['DAILY','WEEKLY','MONTHLY','YEARLY'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              )}
              <div className="col-span-2 space-y-1"><Label>Notes</Label><Input {...register('notes')} /></div>
              <div className="col-span-2 flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditing(null) }}>Cancel</Button>
                <Button type="submit" loading={createMut.isPending || updateMut.isPending}>{editing ? 'Update' : 'Record'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input className="pl-8" placeholder="Search expenses..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <DataTable columns={columns} data={filtered} loading={isLoading} emptyMessage="No expenses recorded" />
    </div>
  )
}

